"""Build the compact data file used by the website.

Reads data/clean/ccdss_tidy.csv (made by 02_clean_ccdss.py) and writes
assets/data/gap_data.json with female and male rates for:
  - overall rows: age-standardized prevalence (measure 1) and incidence (measure 3),
    every place and year
  - age rows: crude prevalence (measure 2) and incidence (measure 4) by broad age
    group, latest year only
Reliability codes: 0 reported, 1 interpret with caution, 2 suppressed,
3 not reported, 4 not available.
"""
import json
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "data" / "clean" / "ccdss_tidy.csv"
OUT = ROOT / "assets" / "data" / "gap_data.json"

REL = {"reported": 0, "interpret with caution": 1, "suppressed": 2, "not reported": 3, "not available": 4}


def rel_code(text):
    for key, code in REL.items():
        if str(text).startswith(key):
            return code
    raise ValueError(f"Unknown reliability: {text}")


def num(x):
    return None if pd.isna(x) else round(float(x), 4)


def main():
    d = pd.read_csv(SRC)
    d = d[d["sex"].isin(["Female", "Male"])].copy()
    d["sx"] = (d["sex"] == "Male").astype(int)
    d["rel"] = d["reliability"].map(rel_code)

    ov = d[(d["age_band"] == "overall") & d["measure_id"].isin([1, 3])]
    overall = [[int(r.condition_id), int(r.measure_id), r.pt, int(r.sx), int(r.year_start),
                num(r.rate), num(r.ci_lower), num(r.ci_upper), int(r.rel)]
               for r in ov.itertuples()]

    ag = d[(d["age_band"] == "broad") & d["measure_id"].isin([2, 4])]
    latest = ag.groupby(["condition_id", "measure_id", "pt"])["year_start"].transform("max")
    ag = ag[ag["year_start"] == latest]
    age = [[int(r.condition_id), int(r.measure_id), r.pt, int(r.sx), int(r.year_start), r.age_group,
            num(r.rate), num(r.ci_lower), num(r.ci_upper), int(r.rel)]
           for r in ag.itertuples()]

    conditions = {str(int(k)): v for k, v in d.groupby("condition_id")["condition"].first().items()}
    out = {
        "conditions": conditions,
        "overall_cols": ["cond", "measure", "pt", "sex", "year", "rate", "lo", "hi", "rel"],
        "overall": overall,
        "age_cols": ["cond", "measure", "pt", "sex", "year", "age", "rate", "lo", "hi", "rel"],
        "age": age,
        "measures": {"1": "Age-standardized prevalence (%)", "2": "Crude prevalence (%)",
                     "3": "Age-standardized incidence (per 100,000)", "4": "Crude incidence (per 100,000)"},
        "rel": {str(v): k for k, v in REL.items()},
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, separators=(",", ":")))
    print(f"Wrote {OUT} ({OUT.stat().st_size/1e6:.2f} MB): {len(overall)} overall rows, {len(age)} age rows")


if __name__ == "__main__":
    main()
