# Tipping the Scales: sex differences in recorded chronic disease across Canada

[![Monthly build check](https://github.com/emmabranch/chronic-disease-sex-gaps/actions/workflows/monthly-check.yml/badge.svg)](https://github.com/emmabranch/chronic-disease-sex-gaps/actions/workflows/monthly-check.yml)

An interactive website comparing how often 21 chronic conditions are recorded in females and males, for Canada and every province and territory, from 2000-01 to 2024-25.

**Live site:** [emmabranch.github.io/chronic-disease-sex-gaps](https://emmabranch.github.io/chronic-disease-sex-gaps/) | **Code:** this repository | **More projects:** [github.com/emmabranch](https://github.com/emmabranch)

![Tipping the Scales project card](images/social-preview.png)

## What it does

- Downloads the Canadian Chronic Disease Surveillance System (CCDSS) open data from the Public Health Agency of Canada and cleans it to one tidy table (287,000 rows).
- Calculates the female to male ratio of age-standardized rates for each condition, place, year, and measure (people living with a condition, and new diagnoses), with 95% confidence intervals from the published intervals.
- Lists 14 findings, each checked against the data and consistent across the last 3 years, with published research on possible reasons.
- Explore: a dot chart of every condition for any place and year, with a trend, age chart, and tile map for each condition.
- Every gap: a grid of every condition in every place, shaded by how far each place is from Canada.
- By age: female to male ratios by age group, marking conditions that switch from one sex to the other with age.
- Since 2000: the change in each ratio from the first year with data to any chosen year.
- Deep dive: rate differences alongside ratios, a random-effects meta-analysis of the variation between provinces and territories, and the average yearly change in each ratio.
- Share cards for each finding (square and story sizes) and CSV downloads of all results.

## Data and licences

- **Data:** Public Health Agency of Canada, Canadian Chronic Disease Surveillance System (CCDSS), [data tool](https://health-infobase.canada.ca/ccdss/data-tool/), under the Open Government Licence (Canada).
- Rates are diagnoses recorded in provincial and territorial health records, not everyone who has a condition. Sex is as recorded in health insurance registries. Differences in recorded rates can reflect who gets tested and diagnosed, not only who gets ill.
- Estimates that PHAC suppressed or did not report are left out.
- **Code:** MIT licence (see [`LICENSE`](LICENSE)). Data keep their original licence, listed above.
- This is an independent portfolio project by Emma Branch. It is not affiliated with or endorsed by the Public Health Agency of Canada.

## How to reproduce

1. Install Python 3.10 or later and Quarto, then the Python packages: `pip install -r requirements.txt`
2. Run the scripts in the `scripts/` folder, in this order (the raw and cleaned CCDSS files are not stored in this repository because of their size; the first two scripts rebuild them):
   - `01_fetch_ccdss.py` downloads the CCDSS data
   - `02_clean_ccdss.py` cleans it to `data/clean/ccdss_tidy.csv` and runs checks
   - `03_build_site_data.py` writes the website data, `assets/data/gap_data.json`
   - `04_deep_dive.py` runs the Deep dive analyses, `assets/data/deep_dive.json`
3. Render the website: `quarto render` (output goes to `docs/`).

## Files

- `index.qmd`, `findings.qmd`, `explore.qmd`, `every-gap.qmd`, `by-age.qmd`, `since-2000.qmd`, `deep-dive.qmd`, `about.qmd`: the website pages
- `assets/js/app.js`: the interactive charts (plain JavaScript and SVG, no libraries)
- `assets/css/app.css`: chart and control styles
- `theme.scss`: this project's colours; `brand.scss`, `_brand.yml`, and `footer.html` come from the shared portfolio brand kit

## Limitations

- **Recorded, not true, prevalence.** Rates count people with a diagnosis recorded in physician billing and hospital records. Sex differences in recorded rates can reflect differences in health care use, testing, and diagnosis, not only in disease occurrence.
- **Sex only.** Sex is as recorded in provincial and territorial health insurance registries. The data do not describe gender.
- **Approximate intervals.** Confidence intervals for the ratios are derived from PHAC's published intervals on the log scale, assuming the female and male estimates are independent.
- **Missing estimates.** Estimates that PHAC suppressed or did not report are left out, so some smaller provinces and territories have gaps.
- **Age.** The age page uses crude rates within age groups for the latest year only.
- **Explanations are not tested here.** Reasons given for each finding come from published research and are possible explanations, not results of this analysis.

## About me

I'm Emma Branch, an epidemiologist and data analyst in British Columbia, and a PhD candidate in Population and Public Health at the University of British Columbia. I've spent about 10 years working with health research data, including registry analytics, REDCap database design, data governance, and performance measurement. I mostly work in R, SAS, and SQL, and build reports and tools with Quarto, Shiny, leaflet, and Power BI. Lately I've been applying the same habits to environmental and ocean data, mostly because I like maps and fish.

[More projects](https://github.com/emmabranch) · [LinkedIn](https://www.linkedin.com/in/embranch/) · emma.branch@gmail.com
