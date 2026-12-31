import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const institutions = pgTable(
  "institutions",
  {
    // Preserves legacy slugs (e.g. "iit-madras") for curated rows,
    // and uses "aishe-<code>" (lowercase) for AISHE-only rows.
    id: text("id").primaryKey(),

    // ── AISHE Source Fields (safely refreshed on re-import) ──────────
    aisheCode: text("aishe_code"),
    aisheCategory: text("aishe_category"), // university | college | standalone | rnd_institute
    aisheName: text("aishe_name"),
    aisheState: text("aishe_state"),
    aisheDistrict: text("aishe_district"),
    aisheAddress: text("aishe_address"),
    aisheCity: text("aishe_city"),
    aishePinCode: text("aishe_pin_code"),
    aisheWebsite: text("aishe_website"),
    aisheManagement: text("aishe_management"),
    aisheEstablished: integer("aishe_established"),
    aisheInstitutionType: text("aishe_institution_type"),
    aisheSpecializedIn: text("aishe_specialized_in"),
    aisheUniversityType: text("aishe_university_type"),
    aisheAffiliatedUniversityId: text("aishe_affiliated_university_id"),
    aisheAffiliatedUniversityName: text("aishe_affiliated_university_name"),
    aisheLocation: text("aishe_location"),
    aisheMinistry: text("aishe_ministry"),
    aisheUploadedYear: text("aishe_uploaded_year"),
    aisheAddedYear: text("aishe_added_year"),
    aisheSurveyYear: text("aishe_survey_year"),
    isPmVidyalakshmi: boolean("is_pm_vidyalakshmi").notNull().default(false),
    nirfSubCode: text("nirf_sub_code"),
    aisheSourceFile: text("aishe_source_file"),
    aisheImportedAt: timestamp("aishe_imported_at", { withTimezone: true }),

    // ── Curated Fields (NEVER overwritten by AISHE re-imports) ───────
    isCurated: boolean("is_curated").notNull().default(false),
    curatedName: text("curated_name"),
    shortName: text("short_name"),
    curatedType: text("curated_type"),
    curatedState: text("curated_state"),
    curatedCity: text("curated_city"),
    curatedEstablished: integer("curated_established"),
    curatedWebsite: text("curated_website"),
    naacGrade: text("naac_grade"),
    nirfRank: integer("nirf_rank"),
    affiliation: text("affiliation"),
    description: text("description"),
    courses: text("courses").array(),
    ugcRecognized: boolean("ugc_recognized"),
    curatedUpdatedAt: timestamp("curated_updated_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("idx_institutions_aishe_code").on(table.aisheCode),
    index("idx_institutions_aishe_category").on(table.aisheCategory),
    index("idx_institutions_aishe_state").on(table.aisheState),
    index("idx_institutions_aishe_management").on(table.aisheManagement),
    index("idx_institutions_curated_type").on(table.curatedType),
    index("idx_institutions_naac_grade").on(table.naacGrade),
    index("idx_institutions_nirf_rank").on(table.nirfRank),
    index("idx_institutions_is_curated").on(table.isCurated),
    index("idx_institutions_pm_vidyalakshmi").on(table.isPmVidyalakshmi),
    index("idx_institutions_state_category").on(
      table.aisheState,
      table.aisheCategory,
    ),
  ],
);

export type InstitutionRow = typeof institutions.$inferSelect;
export type NewInstitutionRow = typeof institutions.$inferInsert;
