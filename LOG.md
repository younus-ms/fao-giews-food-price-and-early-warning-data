# LOG.md — build log · سجل البناء

All times EET (Africa/Cairo). One person built this in one session on 26 December 2026.

## 1. Finding the source · إيجاد المصدر

- The brief gave `https://www.fao.org/giews/food-prices/tool/public/`. That URL now returns a **301 redirect** to `https://fpma.fao.org/giews/fpmat4/` — the FPMA Tool, version 4. The tool itself is a single-page app: the HTML carries no data, so the page was not scraped.
- The tool's own JSON endpoints were located and used instead:
  - series list (domestic): `/giews/v4/global/price_module/api/v1/FpmaSerieDomestic/?limit=5000` → **4,845 series**
  - series list (international): `.../FpmaSerieInternational/?limit=5000` → **90 series**
  - prices: `.../FpmaSeriePrice/?uuid__in=<uuid,...>&periodicity=monthly`
- One probe of the price endpoint without `uuid__in` returns HTTP 400 with the usage message, which confirms the endpoint shape.

## 2. What was pulled · ما سُحب

- 49 batched requests of 25 series each, 20:39–20:42 on 26 December 2026, no failures, no retries needed after the first attempt.
- **1,217 series** (1,127 domestic across 23 countries + 90 international) and **166,538 monthly datapoints**, 1987-01 to 2026-11.
- Every response saved verbatim in `giews-source.zip` under `raw/chunks/`, so the whole snapshot can be rebuilt without the network.
- Nothing was estimated, interpolated or carried forward at any stage.

## 3. Country scope · نطاق البلدان

Egypt first, then Saudi Arabia, Jordan, Türkiye, South Africa, then the neighbours the source covers: Lebanon, Syria, Iraq, Palestine, Israel, Yemen, Libya, Tunisia, Algeria, Chad, Mauritania, Sudan, South Sudan, Ethiopia, Djibouti, Somalia, Kenya, Cyprus.

**Morocco is absent from the source.** The FPMA domestic database carries no Moroccan series at all (checked against the full 4,845-series list, including market and admin-unit names). The brief named Morocco; the dataset cannot support it; no alternative publisher was substituted, and the app says so on the sources screen.


## 4. Errors and oddities found in the source · أخطاء وغرائب في المصدر

Six checks run over the whole snapshot. Two of them changed a figure.

| # | Check | Hits | What was done |
|---|---|---|---|
| 1 | A published price of **exactly zero** between two positive prices | 1 | Treated as a gap. Series "Rice (25% broken)", India: April 2024 published as 0.00 USD/t between 467.00 and 477.25. Verified live against the API twice. The same series also has no published values for May–September 2024. |
| 2 | **Unit conversion factor** contradicting the unit label | 25 | Factor recomputed from the label. 18 Lebanese series priced per "900 gms" carry 0.9 (should be 1.1111) and 6 carry 0.8 for "800 gms" (should be 1.25); 1 Israeli series priced per "750 gms" carries none. Saudi series for the same "900 gms" unit carry 1.111, which confirms the intended convention. Left uncorrected, every per-kilogram comparison made Lebanese rice and flour about 19–20% too cheap. |
| 3 | Series **metadata dates** disagreeing with the datapoints | 9 | Datapoints followed, disagreement recorded. Example: South Africa / Randfontein wheat, metadata start 2007-01, data start 2000-01. |
| 4 | **Constant value runs** of 18+ months | 116 | Kept, flagged. This is what an administered or subsidised price looks like; it affects volatility and seasonality statistics, which state their sample sizes. |
| 5 | **No deflated (real) prices** at all | 3 countries | Somalia, Syria, Yemen (plus the international series). Those analyses use nominal and dollar prices and each card states its basis. |
| 6 | Unit label that **cannot be converted** to kilograms | 24 series | Chad's "Coro" unit, no factor published. Excluded from per-kilogram comparisons rather than assumed. |

### The finding that changed a conclusion

The source converts local prices to dollars at **one exchange rate per month**. Lebanon's series stop in December 2022 with a local price that had risen **3,746%** while the implied rate stayed pinned at **1,507.5 LBP/USD** — the pre-2019 official peg. So the dollar column for Lebanon is not a market-dollar price, and the app says so in the method, in a dedicated analysis, and on the comparison screen. This is why no dollar ranking in this app is presented as a purchasing-power ranking.

## 5. A bug this project caught in itself · خطأ أمسك به المشروع في نفسه

The independent verification script recomputed the 12-month change for Egyptian wheat flour as **−4.90%** while the app printed **+5.2%**. The app's percentage helper was computing `old / new − 1` instead of `new / old − 1`, so every change figure had the wrong sign and the wrong magnitude. It was found because the two implementations shared no code. Fixed, rebuilt, re-verified: 39/39 figures now match. Recorded here because it is the exact failure the verification step exists to catch.


## 6. Build · البناء

- `build/build_snapshot.py` reads the raw chunks and writes `snapshot.json`: 4.83 MB, embedded in the HTML as one JSON block.
- Arabic names for all **217** commodity labels and 24 country/region labels are hand-written in `build/ar_commodity.py`; the build fails if any label is missing.
- `app/engine.js` holds the data model and 18 analysis recipes; `app/sims.js` the five simulations; `app/ui.js` the screens, the SVG chart code and the plain explanations; `app/style.css` the design.
- `build/make.py` inlines CSS, snapshot and JavaScript into one HTML file: **4.81 MB**, no external requests, no libraries.

## 7. Verification · التحقق

- **Independent recomputation.** `verify/verify.py` reads the raw API chunks directly and re-implements the arithmetic with no shared code. 39 figures: 12-month and 60-month changes, seasonal anomalies, coefficients of variation, gap shares, benchmark ratios, the Egyptian basket cost, the published zero and the unit-factor error. `verify/compare.js` drives a real Chrome, finds each figure in the rendered DOM and compares: **39/39 matched**, tolerance 0.5% or 0.06 absolute (the page prints percentages to one decimal).
- **Self-test.** `verify/selftest.js` clicks every screen, every select option, every checkbox, every simulation tab and control, every analysis filter and every collapsed explanation, in both languages: **1,190 actions, zero JavaScript errors**.
- **Visual review.** Real screenshots of all six screens in both languages, inspected and corrected: chart axis ticks were unreadable (fixed), y-axis decimals were noisy on large values (fixed), Arabic figures printed with the sign on the wrong side (fixed with bidi isolation), and a basket sentence said "twelve staples" when Egypt publishes nine of them (fixed).

## 8. What was not done · ما لم يُفعل

- No quantity, consumption, import-volume or calorie figure: the dataset has prices only.
- No official FAO alert is reproduced or claimed; the alert levels here are this project's own stated rule.
- No interpolation anywhere, and no series summed across countries.
