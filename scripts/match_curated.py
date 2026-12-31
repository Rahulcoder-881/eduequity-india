#!/usr/bin/env python3
"""Match the 406 existing curated institutions against AISHE rows in colleges.db.

Outputs:
  - data/curated_aishe_matches.json (safe for review; gitignored or small review artifact)
  - Summary report of exact, fuzzy/uncertain, and unmatched entries to stdout.
"""

from __future__ import annotations

import json
import re
import sqlite3
from collections import defaultdict
from difflib import SequenceMatcher
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ROUTES_FILE = ROOT / "artifacts" / "api-server" / "src" / "routes" / "institutions.ts"
DB_PATH = ROOT / "colleges.db"
OUT_JSON = ROOT / "data" / "curated_aishe_matches.json"

STATE_ALIASES = {
    "pondicherry": "puducherry",
    "jammu & kashmir": "jammu and kashmir",
    "andaman & nicobar islands": "andaman and nicobar islands",
    "andaman & nicobar": "andaman and nicobar islands",
    "dadra & nagar haveli": "the dadra and nagar haveli and daman and diu",
    "daman & diu": "the dadra and nagar haveli and daman and diu",
    "dadra and nagar haveli and daman and diu": "the dadra and nagar haveli and daman and diu",
    "orissa": "odisha",
    "uttaranchal": "uttarakhand",
    "nct of delhi": "delhi",
    "new delhi": "delhi",
}


def norm_state(s: str | None) -> str:
    if not s:
        return ""
    k = " ".join(s.lower().strip().split())
    return STATE_ALIASES.get(k, k)


def norm_name(s: str | None) -> str:
    if not s:
        return ""
    t = s.lower()
    t = t.replace("&", " and ")
    t = re.sub(r"\([^)]*\)", " ", t)
    t = re.sub(r"[^a-z0-9\s]", " ", t)
    # Remove trailing state/city commas already stripped, collapse whitespace
    t = re.sub(r"\s+", " ", t).strip()
    return t


def parse_curated() -> list[dict]:
    text = ROUTES_FILE.read_text(encoding="utf-8")
    # Match single-line object literals in the `institutions` array
    pattern = re.compile(
        r'\{\s*id:\s*"([^"]+)".*?name:\s*"([^"]+)".*?state:\s*"([^"]+)"(?:.*?shortName:\s*"([^"]+)")?',
        re.DOTALL,
    )
    rows: list[dict] = []
    # Restrict to the `const institutions = [ ... ];` block
    start = text.index("const institutions = [")
    end = text.index("];\n", start)
    block = text[start:end]
    for line in block.splitlines():
        line_s = line.strip()
        if not line_s.startswith('{ id: "'):
            continue
        id_m = re.search(r'id:\s*"([^"]+)"', line_s)
        name_m = re.search(r'name:\s*"([^"]+)"', line_s)
        state_m = re.search(r'state:\s*"([^"]+)"', line_s)
        short_m = re.search(r'shortName:\s*"([^"]+)"', line_s)
        type_m = re.search(r'type:\s*"([^"]+)"', line_s)
        if id_m and name_m and state_m:
            rows.append(
                {
                    "id": id_m.group(1),
                    "name": name_m.group(1),
                    "state": state_m.group(1),
                    "shortName": short_m.group(1) if short_m else None,
                    "type": type_m.group(1) if type_m else None,
                }
            )
    return rows


def main() -> int:
    curated = parse_curated()
    conn = sqlite3.connect(DB_PATH)
    aishe_rows = conn.execute(
        """
        SELECT aishe_code, category, name, state, district, management
        FROM institutions
        WHERE category != 'pm_vidyalaxmi'
          AND name IS NOT NULL
          AND state IS NOT NULL
        """
    ).fetchall()
    conn.close()

    by_state: dict[str, list[tuple[str, str, str, str, str, str | None]]] = defaultdict(list)
    by_exact: dict[tuple[str, str], list[tuple]] = defaultdict(list)

    for code, cat, name, state, dist, mgmt in aishe_rows:
        ns = norm_state(state)
        nn = norm_name(name)
        entry = (code, cat, name, state, dist or "", mgmt)
        by_state[ns].append((nn, *entry))
        by_exact[(nn, ns)].append(entry)

    exact_matches = []
    high_matches = []
    uncertain_matches = []
    unmatched = []

    for c in curated:
        ns = norm_state(c["state"])
        nn = norm_name(c["name"])
        hits = by_exact.get((nn, ns), [])

        if len(hits) == 1:
            code, cat, name, state, dist, mgmt = hits[0]
            exact_matches.append(
                {
                    "curatedId": c["id"],
                    "curatedName": c["name"],
                    "curatedState": c["state"],
                    "aisheCode": code,
                    "aisheName": name,
                    "aisheState": state,
                    "aisheCategory": cat,
                    "score": 1.0,
                    "method": "exact",
                }
            )
            continue

        if len(hits) > 1:
            # Prefer university over college/standalone when exact name collides
            sorted_hits = sorted(hits, key=lambda h: {"university": 0, "rnd_institute": 1, "college": 2, "standalone": 3}.get(h[1], 9))
            code, cat, name, state, dist, mgmt = sorted_hits[0]
            uncertain_matches.append(
                {
                    "curatedId": c["id"],
                    "curatedName": c["name"],
                    "curatedState": c["state"],
                    "aisheCode": code,
                    "aisheName": name,
                    "aisheState": state,
                    "aisheCategory": cat,
                    "score": 1.0,
                    "method": "multiple_exact",
                    "candidateCount": len(hits),
                }
            )
            continue

        # Fuzzy match inside same normalized state
        best_score = 0.0
        best_entry = None
        for a_nn, code, cat, name, state, dist, mgmt in by_state.get(ns, []):
            if not a_nn:
                continue
            # Quick length/token filter for speed
            if abs(len(a_nn) - len(nn)) > max(20, int(len(nn) * 0.6)):
                continue
            score = SequenceMatcher(None, nn, a_nn).ratio()
            # Slight bonus if university matches university/central-university/iit/nit/iim
            if score > best_score:
                best_score = score
                best_entry = (code, cat, name, state, dist, mgmt)

        if best_entry and best_score >= 0.90:
            code, cat, name, state, dist, mgmt = best_entry
            high_matches.append(
                {
                    "curatedId": c["id"],
                    "curatedName": c["name"],
                    "curatedState": c["state"],
                    "aisheCode": code,
                    "aisheName": name,
                    "aisheState": state,
                    "aisheCategory": cat,
                    "score": round(best_score, 3),
                    "method": "fuzzy_high",
                }
            )
        elif best_entry and best_score >= 0.72:
            code, cat, name, state, dist, mgmt = best_entry
            uncertain_matches.append(
                {
                    "curatedId": c["id"],
                    "curatedName": c["name"],
                    "curatedState": c["state"],
                    "aisheCode": code,
                    "aisheName": name,
                    "aisheState": state,
                    "aisheCategory": cat,
                    "score": round(best_score, 3),
                    "method": "fuzzy_uncertain",
                }
            )
        else:
            unmatched.append(
                {
                    "curatedId": c["id"],
                    "curatedName": c["name"],
                    "curatedState": c["state"],
                    "bestScore": round(best_score, 3) if best_entry else 0.0,
                    "bestCandidate": best_entry[2] if best_entry else None,
                    "bestCandidateCode": best_entry[0] if best_entry else None,
                }
            )

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    report = {
        "summary": {
            "curatedTotal": len(curated),
            "exact": len(exact_matches),
            "fuzzyHigh": len(high_matches),
            "uncertain": len(uncertain_matches),
            "unmatched": len(unmatched),
        },
        "exact": exact_matches,
        "fuzzyHigh": high_matches,
        "uncertain": uncertain_matches,
        "unmatched": unmatched,
    }
    OUT_JSON.write_text(json.dumps(report, indent=2), encoding="utf-8")

    print("=== CURATED -> AISHE MATCH SUMMARY ===")
    print(f"  Curated total:        {len(curated)}")
    print(f"  Exact (1:1):          {len(exact_matches)}")
    print(f"  Fuzzy high (>=0.90):  {len(high_matches)}")
    print(f"  Uncertain (review):   {len(uncertain_matches)}")
    print(f"  Unmatched:            {len(unmatched)}")
    print()
    print("=== SAMPLE UNCERTAIN MATCHES (first 15) ===")
    for m in uncertain_matches[:15]:
        print(f"  [{m['method']} {m['score']}] {m['curatedId']} | '{m['curatedName']}' -> '{m['aisheName']}' ({m['aisheCode']}, {m['aisheState']})")
    print()
    print("=== SAMPLE UNMATCHED (first 15) ===")
    for m in unmatched[:15]:
        print(f"  [{m['bestScore']}] {m['curatedId']} | '{m['curatedName']}' ({m['curatedState']}) best='{m['bestCandidate']}'")
    print(f"\nFull report written to {OUT_JSON}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
