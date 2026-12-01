"""
02_clean_ccdss.py
Combine the raw CCDSS API downloads into one tidy file.

Input:  data/raw/api/*.json   (from 01_fetch_ccdss.py, left unchanged)
        data/reference/*.csv  (lookup tables for codes)
Output: data/clean/ccdss_tidy.csv   one row per condition, measure, place,
                                    sex, age group, and fiscal year
        data/clean/checks.txt       results of the data checks

Run from the project folder in Terminal:
  python3 scripts/02_clean_ccdss.py

Confidentiality note: the API's "count" field holds unrounded counts, and it
is filled in even for suppressed estimates (counts under 10). This script never
uses that field. Published counts come from "num", which PHAC randomly rounds
to a multiple of 5, and every number is blanked where PHAC suppressed the
estimate. Please keep it that way.
"""

from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw" / "api"
REF = ROOT / "data" / "reference"
OUT = ROOT / "data" / "clean"

SEX = {"F": "Female", "M": "Male", "B": "Both sexes"}

# Data quality flags in the API. Meanings for 3 and 4 are our reading of the
# data, not documented on the technical notes page (verify with PHAC).
FLAG = {
    "0": "reported",
    "1": "suppressed (count under 10)",
    "3": "not reported",
    "4": "not available",
}

# Age groups. "Overall" is each condition's full eligible age range (the one
# used for age-standardized rates); it is worked out from the data below.
BROAD = {"1-19", "10-19", "16-34", "20-34", "35-49", "40-49",
         "50-64", "65-79", "80+"}
NUMBER_COLS = ["rate", "ci_lower", "ci_upper", "cv", "count", "population"]


def fiscal_year(start):
    start = int(start)
    return f"{start}-{str(start + 1)[-2:]}"   # 2019 -> "2019-20"


def load_raw():
    frames = []
    for path in sorted(RAW.glob("dis*_ind*.json")):
        df = pd.read_json(path, dtype=False)   # keep everything as text first
        if not df.empty:
            frames.append(df)
    raw = pd.concat(frames, ignore_index=True)
    print(f"Read {len(frames)} files, {len(raw):,} rows")
    return raw


def tidy(raw):
    conditions = pd.read_csv(REF / "conditions.csv", dtype=str)
    measures = pd.read_csv(REF / "measures.csv", dtype=str)
    geos = pd.read_csv(REF / "geographies.csv", dtype=str)

    # Drop fields we don't publish: "count" (unrounded, and present even for
    # suppressed estimates), "variance" and "standardError" (not needed).
    df = raw.drop(columns=["count", "variance", "standardError"], errors="ignore")
    df = df.rename(columns={
        "dis_id": "condition_id", "indicator": "measure_id",
        "value": "rate", "lower": "ci_lower", "upper": "ci_upper",
        "RateCV": "cv", "num": "count", "den": "population",
        "age": "age_group",
    })

    df = (df.merge(conditions.rename(columns={"dis_id": "condition_id"}), on="condition_id", how="left")
            .merge(measures.rename(columns={"indicator": "measure_id"}), on="measure_id", how="left")
            .merge(geos, on="pt", how="left"))

    df["sex"] = df["sex"].map(SEX)
    df["reliability"] = df["flag"].map(FLAG).fillna("unknown flag")
    df["year_start"] = df["year"].astype(int)
    df["fiscal_year"] = df["year"].map(fiscal_year)
    df["unit"] = df["type"].map({"prevalence": "percent",
                                 "incidence": "per 100,000 people"})

    for col in NUMBER_COLS:
        df[col] = pd.to_numeric(df[col].replace("", pd.NA), errors="coerce")

    # Confidentiality: blank every number where PHAC did not report an estimate.
    not_reported = df["flag"] != "0"
    df.loc[not_reported, NUMBER_COLS] = pd.NA

    # Flag estimates PHAC says to interpret with caution (CV 16.6% to 33.3%).
    caution = (df["flag"] == "0") & (df["cv"] >= 16.6) & (df["cv"] <= 33.3)
    df.loc[caution, "reliability"] = "interpret with caution (CV 16.6% to 33.3%)"

    # Age band type: overall eligible range = the age group used for that
    # condition's age-standardized rows.
    overall = (df.loc[df["standardization"] == "age-standardized"]
                 .groupby("condition_id")["age_group"].first())
    df["age_band"] = "5-year"
    df.loc[df["age_group"].isin(BROAD), "age_band"] = "broad"
    df.loc[df["age_group"] == df["condition_id"].map(overall), "age_band"] = "overall"

    cols = ["condition_id", "condition", "measure_id", "measure", "standardization",
            "type", "unit", "geo_code", "pt", "geography", "sex", "age_group",
            "age_band", "fiscal_year", "year_start", "rate", "ci_lower",
            "ci_upper", "cv", "count", "population", "reliability", "flag"]
    df = df[cols].copy()
    for col in ("condition_id", "measure_id", "geo_code"):
        df[col] = df[col].astype(int)
    return df.sort_values(["condition_id", "measure_id", "geo_code",
                           "age_group", "year_start", "sex"]).reset_index(drop=True)


def check(df, n_raw):
    """Simple data checks. Each line says PASS or FAIL."""
    key = ["condition_id", "measure_id", "pt", "sex", "age_group", "year_start"]
    rep = df.loc[df["flag"] == "0"]
    results = [
        ("Every raw row kept", len(df) == n_raw),
        ("No duplicate rows", not df.duplicated(key).any()),
        ("Every code matched a name",
         df[["condition", "measure", "geography", "sex"]].notna().all().all()),
        ("Only Female, Male, Both sexes", set(df["sex"]) == set(SEX.values())),
        ("No unknown quality flags", (df["reliability"] != "unknown flag").all()),
        ("Unreported rows have no numbers",
         df.loc[df["flag"] != "0", NUMBER_COLS].isna().all().all()),
        ("No published count under 10", (rep["count"].dropna() >= 10).all()),
        ("Reported rows all have a rate", rep["rate"].notna().all()),
        ("Rates sit inside their 95% CI",
         ((rep["rate"] >= rep["ci_lower"] - 0.011) &
          (rep["rate"] <= rep["ci_upper"] + 0.011)).all()),
        ("Prevalence between 0 and 100%",
         rep.loc[rep["type"] == "prevalence", "rate"].between(0, 100).all()),
        ("Years run 2000 to 2024", df["year_start"].between(2000, 2024).all()),
    ]
    lines = [f"{'PASS' if ok else 'FAIL'}  {name}" for name, ok in results]
    summary = (df.groupby("reliability").size().rename("rows").to_string())
    return "\n".join(lines) + "\n\nRows by reliability:\n" + summary + "\n", all(ok for _, ok in results)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    raw = load_raw()
    df = tidy(raw)
    report, ok = check(df, len(raw))
    df.to_csv(OUT / "ccdss_tidy.csv", index=False)
    (OUT / "checks.txt").write_text(report, encoding="utf-8")
    print(report)
    print(f"Wrote {len(df):,} rows to {OUT / 'ccdss_tidy.csv'}")
    print("All checks passed." if ok else "SOME CHECKS FAILED: see above.")


if __name__ == "__main__":
    main()
