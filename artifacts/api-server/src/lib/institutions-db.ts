/**
 * PostgreSQL-backed query layer for /api/institutions* using Drizzle ORM.
 *
 * Activated automatically whenever process.env.DATABASE_URL is configured.
 * All queries are parameterized and leverage indexes defined in 0001_institutions.sql.
 */

import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  isNotNull,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { getDb, institutions, type InstitutionRow } from "@workspace/db";

export const SEARCH_ALIASES: Record<string, string[]> = {
  iit: ["indian institute of technology"],
  nit: ["national institute of technology"],
  iim: ["indian institute of management"],
  iiit: ["indian institute of information technology"],
  aiims: ["all india institute of medical sciences"],
  nlu: ["national law university"],
  iiser: ["indian institute of science education and research"],
  cse: ["computer science", "computer engineering"],
  ece: ["electronics", "communication"],
  eee: ["electrical", "electronics"],
  it: ["information technology"],
  ai: ["artificial intelligence", "machine learning"],
  ml: ["machine learning"],
  btech: ["b.tech", "be "],
  mtech: ["m.tech", "me "],
  llb: ["law", "nlu"],
  mbbs: ["medical", "aiims"],
  mba: ["management", "iim"],
  barch: ["b.arch", "architecture"],
  bdes: ["b.des", "design"],
};

export interface InstitutionQueryParams {
  q?: string;
  type?: string;
  state?: string;
  naac?: string;
  nirfOnly?: boolean;
  management?: string;
  ids?: string[];
  sort?: string;
  page: number;
  limit: number;
}

export interface ApiInstitution {
  id: string;
  name: string;
  shortName?: string | null;
  type: string;
  state: string;
  city: string;
  established?: number | null;
  website?: string | null;
  naacGrade?: string | null;
  nirfRank?: number | null;
  affiliation: string;
  description: string;
  courses: string[];
  ugcRecognized: boolean;
  aisheCode?: string | null;
  management?: string | null;
  district?: string | null;
  location?: string | null;
  isPmVidyalakshmi?: boolean;
  aisheCategory?: string | null;
}

function normalizeExternalWebsite(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  // Reject any other explicit scheme (javascript:, data:, mailto:, etc.)
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return undefined;
  // Accept bare hostnames (e.g. "www.aktmcet.in", "akrdtrust.org/about")
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return undefined;
}

function mapRowToApi(row: InstitutionRow): ApiInstitution {
  const name = row.curatedName ?? row.aisheName ?? "";
  const state = row.curatedState ?? row.aisheState ?? "";
  const city = row.curatedCity ?? row.aisheCity ?? row.aisheDistrict ?? "";
  const type = row.curatedType ?? row.aisheCategory ?? "other";
  const affiliation =
    row.affiliation ??
    row.aisheAffiliatedUniversityName ??
    row.aisheMinistry ??
    row.aisheManagement ??
    "";
  const description =
    row.description ??
    [
      row.aisheInstitutionType,
      row.aisheUniversityType,
      row.aisheSpecializedIn ? `Specialized in ${row.aisheSpecializedIn}` : null,
    ]
      .filter(Boolean)
      .join(" · ");

  return {
    id: row.id,
    name,
    shortName: row.shortName ?? undefined,
    type,
    state,
    city,
    established: row.curatedEstablished ?? row.aisheEstablished ?? undefined,
    website: normalizeExternalWebsite(row.curatedWebsite ?? row.aisheWebsite),
    naacGrade: row.naacGrade ?? undefined,
    nirfRank: row.nirfRank ?? undefined,
    affiliation,
    description,
    courses: row.courses ?? [],
    ugcRecognized: row.ugcRecognized ?? false,
    aisheCode: row.aisheCode ?? undefined,
    management: row.aisheManagement ?? undefined,
    district: row.aisheDistrict ?? undefined,
    location: row.aisheLocation ?? undefined,
    isPmVidyalakshmi: row.isPmVidyalakshmi,
    aisheCategory: row.aisheCategory ?? undefined,
  };
}

const QUERY_CACHE_TTL_MS = 2 * 60 * 1000;
const QUERY_CACHE_MAX = 200;
const queryCache = new Map<string, { expiresAt: number; value: { items: ApiInstitution[]; total: number } }>();

function getCachedQuery(key: string) {
  const entry = queryCache.get(key);
  if (!entry) return undefined;
  if (Date.now() >= entry.expiresAt) {
    queryCache.delete(key);
    return undefined;
  }
  return entry.value;
}

function setCachedQuery(key: string, value: { items: ApiInstitution[]; total: number }) {
  if (queryCache.size >= QUERY_CACHE_MAX) {
    const oldest = queryCache.keys().next().value;
    if (oldest) queryCache.delete(oldest);
  }
  queryCache.set(key, { expiresAt: Date.now() + QUERY_CACHE_TTL_MS, value });
}

function escapeLikePattern(value: string): string {
  return value.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");
}

function buildSearchCondition(rawQuery: string): SQL | undefined {
  const tokens = rawQuery
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8);
  if (tokens.length === 0) return undefined;

  const tokenClauses: SQL[] = [];
  for (const tok of tokens) {
    const terms = [tok, ...(SEARCH_ALIASES[tok.replace(/\./g, "")] ?? [])];
    const orClauses: SQL[] = [];
    for (const term of terms) {
      const pattern = `%${escapeLikePattern(term)}%`;
      orClauses.push(
        ilike(institutions.aisheName, pattern),
        ilike(institutions.curatedName, pattern),
        ilike(institutions.shortName, pattern),
        ilike(institutions.aisheState, pattern),
        ilike(institutions.curatedState, pattern),
        ilike(institutions.aisheDistrict, pattern),
        ilike(institutions.curatedCity, pattern),
        ilike(institutions.aisheCode, pattern),
        ilike(institutions.curatedType, pattern),
        ilike(institutions.aisheInstitutionType, pattern),
        ilike(institutions.description, pattern),
        sql`array_to_string(coalesce(${institutions.courses}, ARRAY[]::text[]), ' ') ILIKE ${pattern}`,
      );
    }
    const combined = or(...orClauses);
    if (combined) tokenClauses.push(combined);
  }
  return tokenClauses.length > 0 ? and(...tokenClauses) : undefined;
}

export async function queryInstitutionsDb(params: InstitutionQueryParams): Promise<{
  items: ApiInstitution[];
  total: number;
}> {
  const cacheKey = JSON.stringify({
    q: params.q?.trim().toLowerCase() ?? "",
    t: params.type ?? "all",
    s: params.state ?? "all",
    m: params.management ?? "all",
    n: params.naac ?? "all",
    nirf: Boolean(params.nirfOnly),
    ids: params.ids ? [...params.ids].sort().join(",") : "",
    sort: params.sort ?? "relevance",
    p: params.page,
    l: params.limit,
  });
  const cached = getCachedQuery(cacheKey);
  if (cached) return cached;

  const db = getDb();
  const conditions: SQL[] = [];

  if (params.ids) {
    if (params.ids.length === 0) return { items: [], total: 0 };
    conditions.push(inArray(institutions.id, params.ids.slice(0, 100)));
  }

  if (params.type && params.type !== "all") {
    conditions.push(
      or(
        eq(institutions.curatedType, params.type),
        eq(institutions.aisheCategory, params.type),
      )!,
    );
  }

  if (params.state && params.state !== "all") {
    conditions.push(
      or(
        eq(institutions.curatedState, params.state),
        eq(institutions.aisheState, params.state),
      )!,
    );
  }

  if (params.management && params.management !== "all") {
    conditions.push(eq(institutions.aisheManagement, params.management));
  }

  if (params.naac && params.naac !== "all") {
    if (params.naac === "any-accredited") {
      conditions.push(isNotNull(institutions.naacGrade));
    } else if (params.naac === "top") {
      conditions.push(inArray(institutions.naacGrade, ["A++", "A+"]));
    } else {
      conditions.push(eq(institutions.naacGrade, params.naac));
    }
  }

  if (params.nirfOnly) {
    conditions.push(isNotNull(institutions.nirfRank));
  }

  if (params.q) {
    const searchClause = buildSearchCondition(params.q);
    if (searchClause) conditions.push(searchClause);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const orderClauses: SQL[] = [];
  const sortMode = params.sort ?? "relevance";
  if (sortMode === "nirf") {
    orderClauses.push(
      sql`${institutions.nirfRank} ASC NULLS LAST`,
      sql`COALESCE(${institutions.curatedName}, ${institutions.aisheName}) ASC`,
    );
  } else if (sortMode === "name") {
    orderClauses.push(
      sql`COALESCE(${institutions.curatedName}, ${institutions.aisheName}) ASC`,
    );
  } else if (sortMode === "oldest") {
    orderClauses.push(
      sql`COALESCE(${institutions.curatedEstablished}, ${institutions.aisheEstablished}) ASC NULLS LAST`,
    );
  } else if (sortMode === "newest") {
    orderClauses.push(
      sql`COALESCE(${institutions.curatedEstablished}, ${institutions.aisheEstablished}) DESC NULLS LAST`,
    );
  } else {
    // Relevance: curated & NIRF-ranked first, then alphabetical
    orderClauses.push(
      desc(institutions.isCurated),
      sql`${institutions.nirfRank} ASC NULLS LAST`,
      asc(sql`COALESCE(${institutions.curatedName}, ${institutions.aisheName})`),
    );
  }

  const offset = (params.page - 1) * params.limit;

  const [rows, totalRows] = await Promise.all([
    db
      .select()
      .from(institutions)
      .where(whereClause)
      .orderBy(...orderClauses)
      .limit(params.limit)
      .offset(offset),
    db.select({ value: count() }).from(institutions).where(whereClause),
  ]);

  const result = {
    items: rows.map(mapRowToApi),
    total: Number(totalRows[0]?.value ?? 0),
  };
  setCachedQuery(cacheKey, result);
  return result;
}

let metaCache: { expiresAt: number; payload: unknown } | null = null;

export async function getInstitutionsMetaDb(): Promise<unknown> {
  if (metaCache && Date.now() < metaCache.expiresAt) {
    return metaCache.payload;
  }

  const db = getDb();
  const [summaryRes, stateRows, typeRows, naacRows] = await Promise.all([
    db
      .select({
        total: count(),
        nirfRankedCount: sql<number>`count(*) filter (where ${institutions.nirfRank} is not null)::int`,
        accreditedTopCount: sql<number>`count(*) filter (where ${institutions.naacGrade} in ('A++', 'A+'))::int`,
        latestSurveyYear: sql<string | null>`max(${institutions.aisheSurveyYear})`,
        latestImportedAt: sql<string | null>`max(${institutions.aisheImportedAt})::text`,
      })
      .from(institutions),
    db
      .select({
        state: sql<string>`COALESCE(${institutions.curatedState}, ${institutions.aisheState})`,
        count: count(),
      })
      .from(institutions)
      .where(sql`COALESCE(${institutions.curatedState}, ${institutions.aisheState}) IS NOT NULL`)
      .groupBy(sql`COALESCE(${institutions.curatedState}, ${institutions.aisheState})`)
      .orderBy(sql`COALESCE(${institutions.curatedState}, ${institutions.aisheState}) ASC`),
    db
      .select({
        type: sql<string>`COALESCE(${institutions.curatedType}, ${institutions.aisheCategory})`,
        count: count(),
      })
      .from(institutions)
      .where(sql`COALESCE(${institutions.curatedType}, ${institutions.aisheCategory}) IS NOT NULL`)
      .groupBy(sql`COALESCE(${institutions.curatedType}, ${institutions.aisheCategory})`)
      .orderBy(desc(count())),
    db
      .select({
        grade: institutions.naacGrade,
        count: count(),
      })
      .from(institutions)
      .where(isNotNull(institutions.naacGrade))
      .groupBy(institutions.naacGrade)
      .orderBy(asc(institutions.naacGrade)),
  ]);

  const summary = summaryRes[0];
  const payload = {
    total: Number(summary?.total ?? 0),
    statesCount: stateRows.length,
    nirfRankedCount: Number(summary?.nirfRankedCount ?? 0),
    accreditedTopCount: Number(summary?.accreditedTopCount ?? 0),
    states: stateRows.map((r) => ({ state: r.state, count: Number(r.count) })),
    types: typeRows.map((r) => ({ type: r.type, count: Number(r.count) })),
    naacGrades: naacRows.map((r) => ({ grade: r.grade as string, count: Number(r.count) })),
    source: "aishe-postgres",
    surveyYear: summary?.latestSurveyYear ?? null,
    lastImportedAt: summary?.latestImportedAt ?? null,
  };

  metaCache = { expiresAt: Date.now() + 5 * 60 * 1000, payload };
  return payload;
}

export async function getInstitutionByIdDb(id: string): Promise<{
  institution: ApiInstitution;
  related: ApiInstitution[];
} | null> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(institutions)
    .where(eq(institutions.id, id))
    .limit(1);

  if (!row) return null;

  const inst = mapRowToApi(row);
  const relatedRows = await db
    .select()
    .from(institutions)
    .where(
      and(
        sql`${institutions.id} <> ${id}`,
        or(
          row.curatedType ? eq(institutions.curatedType, row.curatedType) : undefined,
          row.aisheState ? eq(institutions.aisheState, row.aisheState) : undefined,
        ),
      ),
    )
    .orderBy(
      desc(institutions.isCurated),
      sql`${institutions.nirfRank} ASC NULLS LAST`,
    )
    .limit(6);

  return {
    institution: inst,
    related: relatedRows.map(mapRowToApi),
  };
}
