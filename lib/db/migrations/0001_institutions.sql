-- EduEquity India — Institutions table (AISHE + curated overlay)
-- Safe to run on PostgreSQL 14+ (Neon, Supabase, RDS, local Postgres).
-- Re-runnable (IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS institutions (
  id text PRIMARY KEY,

  -- AISHE source fields (safely refreshed by re-imports)
  aishe_code text,
  aishe_category text,
  aishe_name text,
  aishe_state text,
  aishe_district text,
  aishe_address text,
  aishe_city text,
  aishe_pin_code text,
  aishe_website text,
  aishe_management text,
  aishe_established integer,
  aishe_institution_type text,
  aishe_specialized_in text,
  aishe_university_type text,
  aishe_affiliated_university_id text,
  aishe_affiliated_university_name text,
  aishe_location text,
  aishe_ministry text,
  aishe_uploaded_year text,
  aishe_added_year text,
  aishe_survey_year text,
  is_pm_vidyalakshmi boolean NOT NULL DEFAULT false,
  nirf_sub_code text,
  aishe_source_file text,
  aishe_imported_at timestamptz,

  -- Curated overlay fields (NEVER overwritten by AISHE re-imports)
  is_curated boolean NOT NULL DEFAULT false,
  curated_name text,
  short_name text,
  curated_type text,
  curated_state text,
  curated_city text,
  curated_established integer,
  curated_website text,
  naac_grade text,
  nirf_rank integer,
  affiliation text,
  description text,
  courses text[],
  ugc_recognized boolean,
  curated_updated_at timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_institutions_aishe_code
  ON institutions (aishe_code);

CREATE INDEX IF NOT EXISTS idx_institutions_aishe_category
  ON institutions (aishe_category);

CREATE INDEX IF NOT EXISTS idx_institutions_aishe_state
  ON institutions (aishe_state);

CREATE INDEX IF NOT EXISTS idx_institutions_aishe_management
  ON institutions (aishe_management);

CREATE INDEX IF NOT EXISTS idx_institutions_curated_type
  ON institutions (curated_type);

CREATE INDEX IF NOT EXISTS idx_institutions_naac_grade
  ON institutions (naac_grade);

CREATE INDEX IF NOT EXISTS idx_institutions_nirf_rank
  ON institutions (nirf_rank);

CREATE INDEX IF NOT EXISTS idx_institutions_is_curated
  ON institutions (is_curated);

CREATE INDEX IF NOT EXISTS idx_institutions_pm_vidyalakshmi
  ON institutions (is_pm_vidyalakshmi);

CREATE INDEX IF NOT EXISTS idx_institutions_state_category
  ON institutions (aishe_state, aishe_category);

-- Full-text search GIN index for fast keyword search across 71k+ rows
CREATE INDEX IF NOT EXISTS idx_institutions_search_fts
  ON institutions USING gin (
    to_tsvector(
      'english',
      coalesce(aishe_name, '') || ' ' ||
      coalesce(curated_name, '') || ' ' ||
      coalesce(short_name, '') || ' ' ||
      coalesce(aishe_state, '') || ' ' ||
      coalesce(curated_state, '') || ' ' ||
      coalesce(aishe_district, '') || ' ' ||
      coalesce(curated_city, '') || ' ' ||
      coalesce(aishe_code, '') || ' ' ||
      coalesce(curated_type, '') || ' ' ||
      coalesce(aishe_institution_type, '') || ' ' ||
      coalesce(aishe_university_type, '')
    )
  );
