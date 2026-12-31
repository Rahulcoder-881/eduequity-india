#!/usr/bin/env python3
"""Build a local SQLite database (colleges.db) from AISHE CSV exports in data/aishe/.

Source provenance:
  Open-source AISHE Dashboard exports from https://github.com/arpitagarwala/indian-institutions-data
  (MIT License; originally fetched from https://dashboard.aishe.gov.in/hedirectory/#/hedirectory).

Design principles:
  - Never invent or guess missing values; blank strings / sentinels are stored as NULL.
  - Personal/officer PII columns (emails, phone/mobile numbers, officer names) are skipped.
  - All unmapped columns are explicitly reported during the build.
  - Safe to re-run: rebuilds colleges.db deterministically from data/aishe/*.csv.
"""

from __future__ import annotations

import csv
import os
import sqlite3
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AISHE_DIR = ROOT / "data" / "aishe"
DB_PATH = ROOT / "colleges.db"

NULL_SENTINELS = {"", "-", "--", "n/a", "na", "null", "none", "nil"}

# Canonical column mapping per CSV header variant (lowercase key -> target column)
HEADER_MAP: dict[str, str] = {
    "aishecode": "aishe_code",
    "aishe_code": "aishe_code",
    "name": "name",
    "institutename": "name",
    "institution_name": "name",
    "address1": "address",
    "addressline1": "address",
    "addressline2": "address_line2",
    "city": "city",
    "pincode": "pin_code",
    "statename": "state",
    "state": "state",
    "statecode": "state_code",
    "districtname": "district",
    "district": "district",
    "districtcode": "district_code",
    "website": "website",
    "web_site": "website",
    "manegement": "management",  # Official AISHE API spelling
    "management": "management",
    "managementtype": "management",
    "yearofestablishment": "year_established",
    "institutiontype": "institution_type",
    "specializedin": "specialized_in",
    "uploadedyear": "uploaded_year",
    "addedyear": "added_year",
    "surveyyear": "survey_year",
    "year": "survey_year",
    "universityid": "affiliated_university_id",
    "universityname": "affiliated_university_name",
    "universitytype": "university_type",
    "location": "location",
    "locationname": "location",
    "ministryonosname": "ministry",
    "nirfsubcode": "nirf_sub_code",
}

# Explicitly excluded columns (officer PII or internal workflow metadata)
IGNORED_COLUMNS: set[str] = {
    "requestid",
    "id",
    "locationid",
    "ministryonosid",
    "createddate",
    "status",
    "documentfile",
    "institutedetails",
    "actiondate",
    "actionby",
    "remarks",
    "nodalofficername",
    "nodalofficerdesignation",
    "nodalofficeremail",
    "nodalofficergender",
    "nodalofficertelephone",
    "nodalofficermobile",
    "headofficername",
    "headofficerdesignation",
    "headofficeremail",
    "headofficermobile",
    "headofficertelephone",
    "headofficergender",
}

CATEGORY_BY_FILENAME: dict[str, str] = {
    "universities.csv": "university",
    "colleges.csv": "college",
    "standalones.csv": "standalone",
    "pm_vidyalaxmi.csv": "pm_vidyalaxmi",
    "rnd_institutes.csv": "rnd_institute",
}


def clean(val: str | None) -> str | None:
    if val is None:
        return None
    text = " ".join(val.replace("\r", " ").replace("\n", " ").split()).strip()
    if text.lower() in NULL_SENTINELS:
        return None
    return text


def clean_int(val: str | None) -> int | None:
    text = clean(val)
    if text is None:
        return None
    if text.isdigit():
        num = int(text)
        return num if 1500 <= num <= 2030 else None
    return None


def init_schema(conn: sqlite3.Connection) -> None:
    conn.executescript(
        """
        DROP TABLE IF EXISTS institutions;
        CREATE TABLE institutions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            aishe_code TEXT,
            category TEXT NOT NULL,
            source_file TEXT NOT NULL,
            name TEXT,
            address TEXT,
            city TEXT,
            pin_code TEXT,
            state TEXT,
            district TEXT,
            website TEXT,
            management TEXT,
            year_established INTEGER,
            institution_type TEXT,
            specialized_in TEXT,
            uploaded_year TEXT,
            added_year TEXT,
            survey_year TEXT,
            affiliated_university_id TEXT,
            affiliated_university_name TEXT,
            university_type TEXT,
            location TEXT,
            ministry TEXT,
            nirf_sub_code TEXT
        );
        CREATE INDEX idx_inst_aishe_code ON institutions(aishe_code);
        CREATE INDEX idx_inst_category ON institutions(category);
        CREATE INDEX idx_inst_state ON institutions(state);
        CREATE INDEX idx_inst_name ON institutions(name);
        """
    )


def main() -> int:
    if not AISHE_DIR.exists():
        print(f"ERROR: Directory not found: {AISHE_DIR}", file=sys.stderr)
        return 1

    csv_files = sorted(AISHE_DIR.glob("*.csv"))
    if not csv_files:
        print(f"ERROR: No CSV files found in {AISHE_DIR}", file=sys.stderr)
        return 1

    if DB_PATH.exists():
        DB_PATH.unlink()

    conn = sqlite3.connect(DB_PATH)
    init_schema(conn)

    insert_sql = """
        INSERT INTO institutions (
            aishe_code, category, source_file, name, address, city, pin_code,
            state, district, website, management, year_established,
            institution_type, specialized_in, uploaded_year, added_year,
            survey_year, affiliated_university_id, affiliated_university_name,
            university_type, location, ministry, nirf_sub_code
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    """

    total_rows = 0
    file_stats: list[tuple[str, str, int, list[str], list[str]]] = []
    seen_aishe: Counter[str] = Counter()
    seen_aishe_cat: Counter[tuple[str, str]] = Counter()
    seen_name_state: Counter[tuple[str, str]] = Counter()
    blank_counts: Counter[str] = Counter()
    checked_fields = [
        "aishe_code",
        "name",
        "state",
        "district",
        "address",
        "website",
        "management",
        "year_established",
        "institution_type",
        "university_type",
        "affiliated_university_name",
        "location",
    ]

    with conn:
        for csv_path in csv_files:
            filename = csv_path.name
            category = CATEGORY_BY_FILENAME.get(filename.lower(), csv_path.stem)
            unmapped: list[str] = []
            ignored: list[str] = []
            rows_in_file = 0

            with csv_path.open("r", encoding="utf-8-sig", newline="") as fh:
                reader = csv.DictReader(fh)
                if not reader.fieldnames:
                    print(f"WARNING: Empty header in {filename}")
                    continue

                col_map: dict[str, str] = {}
                for raw_col in reader.fieldnames:
                    key = raw_col.strip().lower().replace(" ", "_")
                    if key in HEADER_MAP:
                        col_map[raw_col] = HEADER_MAP[key]
                    elif key in IGNORED_COLUMNS:
                        ignored.append(raw_col)
                    else:
                        unmapped.append(raw_col)

                batch: list[tuple] = []
                for row in reader:
                    mapped: dict[str, str | None] = defaultdict(lambda: None)
                    for raw_col, target in col_map.items():
                        val = clean(row.get(raw_col))
                        if target == "address_line2" and val:
                            prev = mapped.get("address")
                            mapped["address"] = f"{prev}, {val}" if prev else val
                        elif val is not None and mapped.get(target) is None:
                            mapped[target] = val

                    year_est = clean_int(mapped.get("year_established"))
                    aishe_code = mapped.get("aishe_code")
                    name = mapped.get("name")
                    state = mapped.get("state")

                    if aishe_code:
                        seen_aishe[aishe_code] += 1
                        seen_aishe_cat[(aishe_code, category)] += 1
                    if name and state:
                        seen_name_state[(name.lower(), state.lower())] += 1

                    record = {
                        "aishe_code": aishe_code,
                        "name": name,
                        "state": state,
                        "district": mapped.get("district"),
                        "address": mapped.get("address"),
                        "website": mapped.get("website"),
                        "management": mapped.get("management"),
                        "year_established": year_est,
                        "institution_type": mapped.get("institution_type"),
                        "university_type": mapped.get("university_type"),
                        "affiliated_university_name": mapped.get("affiliated_university_name"),
                        "location": mapped.get("location"),
                    }
                    for field in checked_fields:
                        if record[field] is None or record[field] == "":
                            blank_counts[field] += 1

                    batch.append(
                        (
                            aishe_code,
                            category,
                            filename,
                            name,
                            mapped.get("address"),
                            mapped.get("city"),
                            mapped.get("pin_code"),
                            state,
                            mapped.get("district"),
                            mapped.get("website"),
                            mapped.get("management"),
                            year_est,
                            mapped.get("institution_type"),
                            mapped.get("specialized_in"),
                            mapped.get("uploaded_year"),
                            mapped.get("added_year"),
                            mapped.get("survey_year"),
                            mapped.get("affiliated_university_id"),
                            mapped.get("affiliated_university_name"),
                            mapped.get("university_type"),
                            mapped.get("location"),
                            mapped.get("ministry"),
                            mapped.get("nirf_sub_code"),
                        )
                    )
                    rows_in_file += 1
                    total_rows += 1

                conn.executemany(insert_sql, batch)

            file_stats.append((filename, category, rows_in_file, unmapped, ignored))

    # Print Stage 1 Audit Report
    db_size_mb = os.path.getsize(DB_PATH) / (1024 * 1024)
    print(f"=== BUILD COMPLETE ===")
    print(f"SQLite DB: {DB_PATH} ({db_size_mb:.2f} MB)")
    print(f"Total rows inserted: {total_rows:,}")
    print()

    print("=== FILE & HEADER MAPPING AUDIT ===")
    for filename, category, count, unmapped, ignored in file_stats:
        print(f"- {filename} (category={category}): {count:,} rows")
        print(f"    unmapped columns: {unmapped if unmapped else 'NONE'}")
        if ignored:
            print(f"    intentionally skipped (PII/internal): {len(ignored)} cols ({', '.join(ignored)})")
    print()

    print("=== COUNTS BY CATEGORY ===")
    for cat, cnt in conn.execute(
        "SELECT category, COUNT(*) FROM institutions GROUP BY category ORDER BY COUNT(*) DESC"
    ):
        print(f"  {cat:<18} {cnt:>7,}")
    print()

    print("=== COUNTS BY STATE (top 40 / all) ===")
    for st, cnt in conn.execute(
        "SELECT COALESCE(state, '<BLANK>'), COUNT(*) FROM institutions GROUP BY state ORDER BY COUNT(*) DESC"
    ):
        print(f"  {st:<42} {cnt:>7,}")
    print()

    print("=== BLANK / NULL FIELD COUNTS ===")
    for field in checked_fields:
        pct = (blank_counts[field] / total_rows * 100) if total_rows else 0
        print(f"  {field:<28} {blank_counts[field]:>7,} ({pct:5.1f}%)")
    print()

    dup_aishe_global = {k: v for k, v in seen_aishe.items() if v > 1}
    dup_aishe_same_cat = {k: v for k, v in seen_aishe_cat.items() if v > 1}
    dup_name_state = {k: v for k, v in seen_name_state.items() if v > 1}
    print("=== DUPLICATES AUDIT ===")
    print(f"  Unique non-blank aishe_code:        {len(seen_aishe):,}")
    print(f"  aishe_code appearing >1x (all):     {len(dup_aishe_global):,}")
    print(f"  aishe_code appearing >1x (same cat):{len(dup_aishe_same_cat):,}")
    print(f"  (name, state) appearing >1x:        {len(dup_name_state):,}")
    if dup_aishe_same_cat:
        print("  Sample same-category duplicate aishe_codes:")
        for (code, cat), cnt in list(dup_aishe_same_cat.items())[:10]:
            print(f"    {code} ({cat}): {cnt}x")
    if dup_aishe_global:
        cross_cat = []
        for code, cnt in list(dup_aishe_global.items())[:10]:
            cats = [r[0] for r in conn.execute("SELECT DISTINCT category FROM institutions WHERE aishe_code = ?", (code,))]
            cross_cat.append((code, cnt, cats))
        print("  Sample cross-file duplicate aishe_codes:")
        for code, cnt, cats in cross_cat:
            print(f"    {code}: {cnt}x across {cats}")
    print()

    print("=== TOP MANAGEMENT VALUES ===")
    for val, cnt in conn.execute(
        "SELECT COALESCE(management, '<BLANK>'), COUNT(*) FROM institutions GROUP BY management ORDER BY COUNT(*) DESC LIMIT 12"
    ):
        print(f"  {val:<42} {cnt:>7,}")

    conn.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
