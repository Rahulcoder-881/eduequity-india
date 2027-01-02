-- EduEquity India — Performance indexes for 71k+ AISHE institutions
-- Safe to re-run (IF NOT EXISTS).

-- Enable trigram indexing so ILIKE '%term%' queries use GIN indexes instead of seq scans
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_institutions_relevance_sort
  ON institutions (
    is_curated DESC,
    nirf_rank ASC NULLS LAST,
    (COALESCE(curated_name, aishe_name)) ASC
  );

CREATE INDEX IF NOT EXISTS idx_institutions_trgm_aishe_name
  ON institutions USING gin (aishe_name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_institutions_trgm_curated_name
  ON institutions USING gin (curated_name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_institutions_trgm_short_name
  ON institutions USING gin (short_name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_institutions_trgm_aishe_code
  ON institutions USING gin (aishe_code gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_institutions_trgm_aishe_district
  ON institutions USING gin (aishe_district gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_institutions_coalesce_state
  ON institutions ((COALESCE(curated_state, aishe_state)));

CREATE INDEX IF NOT EXISTS idx_institutions_coalesce_type
  ON institutions ((COALESCE(curated_type, aishe_category)));
