"""
01_fetch_ccdss.py
Download CCDSS incidence and prevalence data from the Health Infobase API.

Source: Public Health Agency of Canada, Canadian Chronic Disease Surveillance
System (CCDSS), via https://health-infobase.canada.ca/ccdss/data-tool/
Licence: Open Government Licence - Canada.

What it does:
  For each condition in data/reference/conditions.csv and each measure in
  data/reference/measures.csv, it asks the API for every geography, sex,
  age group, and year, and saves the reply unchanged as JSON in data/raw/api/.

Run from the project folder (bc-sex-differences) in Terminal:
  python3 scripts/01_fetch_ccdss.py

Uses only Python's standard library, so there is nothing to install.
Files already downloaded are skipped, so it is safe to run again.
"""

import csv
import json
import time
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://health-infobase.canada.ca/api/CCDSS_v2025/query"
ROOT = Path(__file__).resolve().parent.parent
REF = ROOT / "data" / "reference"
OUT = ROOT / "data" / "raw" / "api"
PAUSE_SECONDS = 1.0  # be polite to the server
TRIES = 3


def read_ids(path, column):
    with open(path, newline="", encoding="utf-8") as f:
        return [row[column] for row in csv.DictReader(f)]


def fetch(dis_id, indicator):
    """Ask the API for one condition and one measure; return the parsed JSON."""
    sql = f"SELECT * FROM data WHERE dis_id = {dis_id} AND indicator = {indicator}"
    url = API + "?q=" + urllib.parse.quote(sql)
    for attempt in range(1, TRIES + 1):
        try:
            with urllib.request.urlopen(url, timeout=120) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except Exception as err:  # network hiccup or server busy
            print(f"    attempt {attempt} failed: {err}")
            time.sleep(5 * attempt)
    raise RuntimeError(f"Gave up on dis_id={dis_id}, indicator={indicator}")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    conditions = read_ids(REF / "conditions.csv", "dis_id")
    measures = read_ids(REF / "measures.csv", "indicator")
    log = []

    for dis_id in conditions:
        for indicator in measures:
            path = OUT / f"dis{int(dis_id):02d}_ind{int(indicator):02d}.json"
            if path.exists():
                print(f"skip  {path.name} (already downloaded)")
                continue
            print(f"fetch {path.name} ...", end=" ", flush=True)
            rows = fetch(dis_id, indicator)
            path.write_text(json.dumps(rows), encoding="utf-8")
            print(f"{len(rows):,} rows")
            log.append({"file": path.name, "dis_id": dis_id,
                        "indicator": indicator, "rows": len(rows)})
            time.sleep(PAUSE_SECONDS)

    # Record what was downloaded and when, for the methods page.
    stamp = time.strftime("%Y-%m-%d %H:%M")
    with open(OUT / "download_log.csv", "a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["downloaded", "file", "dis_id", "indicator", "rows"])
        if f.tell() == 0:
            writer.writeheader()
        for row in log:
            writer.writerow({"downloaded": stamp, **row})

    print(f"\nDone. {len(log)} new files in {OUT}")


if __name__ == "__main__":
    main()
