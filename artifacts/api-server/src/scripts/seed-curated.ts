/**
 * One-time / re-runnable seeder for the 406 curated institution overlay fields.
 *
 * Updates ONLY curated columns on matching `id` rows (or inserts unmatched curated rows
 * with `aishe_code = NULL`) — preserving all AISHE fields imported by `import-aishe.ts`.
 *
 * Usage:
 *   DATABASE_URL="postgresql://..." pnpm --filter @workspace/api-server exec tsx src/scripts/seed-curated.ts
 */

import { sql } from "drizzle-orm";
import { getDb, closeDb, institutions, type NewInstitutionRow } from "@workspace/db";
import { validatedInstitutions } from "../routes/institutions";

const BATCH_SIZE = 100;

async function main() {
  if (!process.env.DATABASE_URL?.trim()) {
    console.error("ERROR: DATABASE_URL is required.");
    process.exit(1);
  }

  const now = new Date();
  const rows: NewInstitutionRow[] = validatedInstitutions.map((inst) => ({
    id: inst.id,
    isCurated: true,
    curatedName: inst.name,
    shortName: inst.shortName ?? null,
    curatedType: inst.type,
    curatedState: inst.state,
    curatedCity: inst.city,
    curatedEstablished: inst.established,
    curatedWebsite: inst.website,
    naacGrade: inst.naacGrade ?? null,
    nirfRank: inst.nirfRank ?? null,
    affiliation: inst.affiliation,
    description: inst.description,
    courses: inst.courses,
    ugcRecognized: inst.ugcRecognized,
    curatedUpdatedAt: now,
  }));

  const db = getDb();
  let done = 0;

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);
    await db
      .insert(institutions)
      .values(batch)
      .onConflictDoUpdate({
        target: institutions.id,
        set: {
          isCurated: true,
          curatedName: sql`excluded.curated_name`,
          shortName: sql`excluded.short_name`,
          curatedType: sql`excluded.curated_type`,
          curatedState: sql`excluded.curated_state`,
          curatedCity: sql`excluded.curated_city`,
          curatedEstablished: sql`excluded.curated_established`,
          curatedWebsite: sql`excluded.curated_website`,
          naacGrade: sql`excluded.naac_grade`,
          nirfRank: sql`excluded.nirf_rank`,
          affiliation: sql`excluded.affiliation`,
          description: sql`excluded.description`,
          courses: sql`excluded.courses`,
          ugcRecognized: sql`excluded.ugc_recognized`,
          curatedUpdatedAt: sql`excluded.curated_updated_at`,
        },
      });
    done += batch.length;
    console.log(`  Seeded curated overlay ${done} / ${rows.length}`);
  }

  await closeDb();
  console.log("Curated overlay seed complete.");
}

main().catch((err) => {
  console.error("Curated seed failed:", err);
  process.exit(1);
});
