/**
 * Idempotent AISHE -> PostgreSQL importer (Drizzle ORM + @workspace/db).
 *
 * Usage:
 *   # Dry run (no DATABASE_URL required, reads data/aishe/*.csv + data/curated_aishe_matches.json)
 *   pnpm --filter @workspace/api-server exec tsx src/scripts/import-aishe.ts --dry-run
 *
 *   # Live upsert into Postgres (safe to re-run after every new AISHE export)
 *   DATABASE_URL="postgresql://..." pnpm --filter @workspace/api-server exec tsx src/scripts/import-aishe.ts
 *
 * Guarantees:
 *   - NEVER overwrites curated columns (isCurated, curatedName, shortName, curatedType,
 *     curatedState, curatedCity, curatedEstablished, curatedWebsite, naacGrade, nirfRank,
 *     affiliation, description, courses, ugcRecognized, curatedUpdatedAt).
 *   - Preserves existing curated slug IDs (e.g. "iit-madras") so old links & saved colleges never break.
 *   - Normalizes "Pondicherry" -> "Puducherry".
 *   - Stores pm_vidyalaxmi.csv rows as boolean flags (isPmVidyalakshmi, nirfSubCode) on matching aishe_code rows
 *     instead of creating duplicate institution records.
 *   - Never invents or guesses missing values (blank strings / sentinels stored as NULL).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sql } from "drizzle-orm";
import { getDb, closeDb, institutions, type NewInstitutionRow } from "@workspace/db";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../../../..");
const AISHE_DIR = path.join(ROOT, "data", "aishe");
const MATCHES_FILE = path.join(ROOT, "data", "curated_aishe_matches.json");
const BATCH_SIZE = 500;
const NULL_SENTINELS = new Set(["", "-", "--", "n/a", "na", "null", "none", "nil"]);

const STATE_NORMALIZATION: Record<string, string> = {
  Pondicherry: "Puducherry",
  "Jammu & Kashmir": "Jammu and Kashmir",
};

interface MatchEntry {
  curatedId: string;
  aisheCode: string;
  score: number;
  method: string;
}

interface MatchReport {
  exact: MatchEntry[];
  fuzzyHigh: MatchEntry[];
  uncertain: MatchEntry[];
}

function clean(val: string | undefined): string | null {
  if (val === undefined) return null;
  const text = val.replace(/\r?\n/g, " ").replace(/\s+/g, " ").trim();
  if (NULL_SENTINELS.has(text.toLowerCase())) return null;
  return text;
}

function cleanState(val: string | undefined): string | null {
  const s = clean(val);
  if (!s) return null;
  return STATE_NORMALIZATION[s] ?? s;
}

function cleanInt(val: string | undefined): number | null {
  const text = clean(val);
  if (!text || !/^\d+$/.test(text)) return null;
  const num = Number.parseInt(text, 10);
  return num >= 1500 && num <= 2030 ? num : null;
}

/** RFC 4180-safe CSV parser handling quoted commas and escaped quotes. */
function parseCsv(content: string): Record<string, string>[] {
  const text = content.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  if (rows.length === 0) return [];
  const header = rows[0].map((h) => h.trim());
  const out: Record<string, string>[] = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (r.length === 1 && r[0].trim() === "") continue;
    const obj: Record<string, string> = {};
    for (let j = 0; j < header.length; j++) {
      obj[header[j]] = r[j] ?? "";
    }
    out.push(obj);
  }
  return out;
}

function loadConfirmedCuratedMap(): Map<string, string> {
  // Maps aisheCode -> preserved curated slug id (only exact + high-confidence >= 0.90 matches)
  const map = new Map<string, string>();
  if (!fs.existsSync(MATCHES_FILE)) return map;
  const report = JSON.parse(fs.readFileSync(MATCHES_FILE, "utf8")) as MatchReport;
  for (const m of [...report.exact, ...report.fuzzyHigh]) {
    if (!map.has(m.aisheCode)) {
      map.set(m.aisheCode, m.curatedId);
    }
  }
  return map;
}

function makeId(aisheCode: string, curatedByCode: Map<string, string>): string {
  return curatedByCode.get(aisheCode) ?? `aishe-${aisheCode.toLowerCase().replace(/[^a-z0-9-]+/g, "-")}`;
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  if (!dryRun && !process.env.DATABASE_URL?.trim()) {
    console.error("ERROR: DATABASE_URL is required (or pass --dry-run to preview).");
    process.exit(1);
  }

  const now = new Date();
  const curatedByCode = loadConfirmedCuratedMap();

  // 1. Load PM Vidyalakshmi overlay tags keyed by aisheCode (deduplicated)
  const pmvMap = new Map<string, { nirfSubCode: string | null }>();
  const pmvFile = path.join(AISHE_DIR, "pm_vidyalaxmi.csv");
  if (fs.existsSync(pmvFile)) {
    for (const r of parseCsv(fs.readFileSync(pmvFile, "utf8"))) {
      const code = clean(r.aisheCode);
      if (!code) continue;
      if (!pmvMap.has(code)) {
        pmvMap.set(code, { nirfSubCode: clean(r.nirfSubCode) });
      }
    }
  }

  // 2. Load primary AISHE institution records keyed by unique aisheCode
  const byCode = new Map<string, NewInstitutionRow>();
  const sources: { file: string; category: string }[] = [
    { file: "universities.csv", category: "university" },
    { file: "rnd_institutes.csv", category: "rnd_institute" },
    { file: "colleges.csv", category: "college" },
    { file: "standalones.csv", category: "standalone" },
  ];

  for (const src of sources) {
    const filePath = path.join(AISHE_DIR, src.file);
    if (!fs.existsSync(filePath)) {
      console.warn(`WARN: Missing ${filePath}, skipping.`);
      continue;
    }
    const rows = parseCsv(fs.readFileSync(filePath, "utf8"));
    for (const r of rows) {
      const code = clean(r.aisheCode);
      if (!code || byCode.has(code)) continue;
      const pmv = pmvMap.get(code);
      const addr1 = clean(r.address1) ?? clean(r.addressLine1);
      const addr2 = clean(r.addressLine2);
      const address = [addr1, addr2].filter(Boolean).join(", ") || null;

      byCode.set(code, {
        id: makeId(code, curatedByCode),
        aisheCode: code,
        aisheCategory: src.category,
        aisheName: clean(r.name),
        aisheState: cleanState(r.stateName),
        aisheDistrict: clean(r.districtName),
        aisheAddress: address,
        aisheCity: clean(r.city),
        aishePinCode: clean(r.pinCode),
        aisheWebsite: clean(r.webSite),
        aisheManagement: clean(r.manegement) ?? clean(r.management),
        aisheEstablished: cleanInt(r.yearOfEstablishment),
        aisheInstitutionType: clean(r.institutionType),
        aisheSpecializedIn: clean(r.specializedIn),
        aisheUniversityType: clean(r.universityType),
        aisheAffiliatedUniversityId: clean(r.universityId),
        aisheAffiliatedUniversityName: clean(r.universityName),
        aisheLocation: clean(r.location) ?? clean(r.locationName),
        aisheMinistry: clean(r.ministryOnosName),
        aisheUploadedYear: clean(r.uploadedYear),
        aisheAddedYear: clean(r.addedYear),
        aisheSurveyYear: clean(r.surveyYear),
        isPmVidyalakshmi: Boolean(pmv),
        nirfSubCode: pmv?.nirfSubCode ?? null,
        aisheSourceFile: src.file,
        aisheImportedAt: now,
      });
    }
  }

  const allRows = [...byCode.values()];
  console.log(`Prepared ${allRows.length.toLocaleString()} unique AISHE institutions.`);
  console.log(`  PM Vidyalakshmi flags applied: ${allRows.filter((r) => r.isPmVidyalakshmi).length.toLocaleString()}`);
  console.log(`  Matched to curated slug IDs:   ${curatedByCode.size.toLocaleString()}`);

  if (dryRun) {
    console.log("Dry run complete — no database writes performed.");
    return;
  }

  const db = getDb();
  let upserted = 0;

  for (let i = 0; i < allRows.length; i += BATCH_SIZE) {
    const batch = allRows.slice(i, i + BATCH_SIZE);
    await db
      .insert(institutions)
      .values(batch)
      .onConflictDoUpdate({
        target: institutions.aisheCode,
        // ONLY update AISHE-owned columns. Curated columns are NEVER overwritten.
        set: {
          aisheCategory: sql`excluded.aishe_category`,
          aisheName: sql`excluded.aishe_name`,
          aisheState: sql`excluded.aishe_state`,
          aisheDistrict: sql`excluded.aishe_district`,
          aisheAddress: sql`excluded.aishe_address`,
          aisheCity: sql`excluded.aishe_city`,
          aishePinCode: sql`excluded.aishe_pin_code`,
          aisheWebsite: sql`excluded.aishe_website`,
          aisheManagement: sql`excluded.aishe_management`,
          aisheEstablished: sql`excluded.aishe_established`,
          aisheInstitutionType: sql`excluded.aishe_institution_type`,
          aisheSpecializedIn: sql`excluded.aishe_specialized_in`,
          aisheUniversityType: sql`excluded.aishe_university_type`,
          aisheAffiliatedUniversityId: sql`excluded.aishe_affiliated_university_id`,
          aisheAffiliatedUniversityName: sql`excluded.aishe_affiliated_university_name`,
          aisheLocation: sql`excluded.aishe_location`,
          aisheMinistry: sql`excluded.aishe_ministry`,
          aisheUploadedYear: sql`excluded.aishe_uploaded_year`,
          aisheAddedYear: sql`excluded.aishe_added_year`,
          aisheSurveyYear: sql`excluded.aishe_survey_year`,
          isPmVidyalakshmi: sql`excluded.is_pm_vidyalakshmi`,
          nirfSubCode: sql`excluded.nirf_sub_code`,
          aisheSourceFile: sql`excluded.aishe_source_file`,
          aisheImportedAt: sql`excluded.aishe_imported_at`,
        },
      });
    upserted += batch.length;
    if (upserted % 10_000 === 0 || upserted === allRows.length) {
      console.log(`  Upserted ${upserted.toLocaleString()} / ${allRows.length.toLocaleString()}`);
    }
  }

  await closeDb();
  console.log("AISHE import completed cleanly.");
}

main().catch((err) => {
  console.error("AISHE import failed:", err);
  process.exit(1);
});
