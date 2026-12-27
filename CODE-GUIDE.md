# CODE-GUIDE.md — how this is built and how to check it · دليل الكود

No libraries, no frameworks, no build tool beyond Python's standard library. The deliverable is one HTML file; everything else exists to produce or check it.

## File map · خريطة الملفات

```
app/
  index.html      shell: header, six empty screen containers, one JSON block, four script tags
  style.css       design system, RTL-aware (logical properties, no left/right margins)
  engine.js       data model, series access, 18 analysis recipes, section plan, data-quality analyses
  sims.js         five simulations, each with controls, run(), formula, reverse calculation
  ui.js           i18n, SVG chart builder, plain-explanation builder, the six screens, boot
build/
  build_snapshot.py   raw chunks -> snapshot.json (+ quality.json, gap report)
  ar_commodity.py     Arabic names for all 217 commodity labels
  make.py             inlines CSS + snapshot + JS into out/giews-food-prices.html
verify/
  cdp.js          ~120-line Chrome DevTools Protocol driver using node's built-in WebSocket
  verify.py       independent recomputation from the RAW chunks (no shared code with the app)
  compare.js      runs the app in Chrome, reads the printed figures from the DOM, compares
  selftest.js     1,190 clicks across every screen, control and analysis, both languages
  expected.json / verify-report.json / selftest-report.json   the evidence
```

## Data model · نموذج البيانات

`snapshot.json` is one object:

- `meta` — source URLs, retrieval date, licence, counts.
- `commodity_ar` — the Arabic label for every commodity.
- `quality.checks` — the six data-quality results.
- `countries[]` — iso3, English and Arabic names, tier (1 = Egypt, 2 = the four next, 3 = neighbours), region.
- `series[]` — one per published series: `c` country, `m` market, `cm` commodity, `cur`, `un`, `cv` (unit factor to per-kilogram, corrected where the source was wrong), `cv0` (the factor as published), `src` source, `calc` monthly averaged by FAO from finer data, and `p`: an array of `[yyyymm, local, real, usd]`.

`p` is **sparse**: a month the source did not publish is simply absent. Nothing in the code fills it. `gaps()` walks the span and reports what is missing; `valAt()` returns `null` rather than a neighbour.

## The 18 analysis recipes · وصفات التحليل

Each recipe takes a target series and returns `{indicator, year, title, value, figure, formula, assumption, conclusion, chart}` in both languages, or `null` when the data cannot support it (too short, or the exact comparison month is missing). `buildAnalyses()` walks eight sections and calls them in order; the numbers are assigned sequentially and never shift between runs.

| Recipe | What it computes |
|---|---|
| `changeAnalysis` | 12- and 60-month change, nominal / real / dollar |
| `anomalyAnalysis` | latest price against the same calendar month in the previous five years |
| `volatilityAnalysis` | coefficient of variation over 60 months |
| `fxAnalysis` | local-currency change minus dollar change = the currency effect |
| `peakAnalysis` | distance below the record month |
| `gapAnalysis` | share of the span that is missing, longest hole |
| `seasonalityAnalysis` | average by calendar month, peak-to-trough spread |
| `rankAnalysis` | one commodity ranked across every country that publishes it, Egypt's position |
| `benchmarkAnalysis` | domestic USD/kg against FAO's international benchmark |
| `spreadAnalysis` | dearest market against cheapest, same month, same country |
| `breadthAnalysis` | share of a country's series rising in real terms |
| `ewAnalysis` | high and medium alerts per country on the stated rule |
| `dqZero` `dqConv` `dqGaps` `dqNoReal` `dqSticky` `dqMeta` `dqFx` | the seven data-quality findings |

## Simulations · المحاكاة

`SIMS[]` in `sims.js`. Each entry declares `controls` (country, commodity, numbers) and a `run(p)` that returns `{stats, chart:{measured, projected, ymBreak}, formula, note, reverse}`. The chart always draws measured as a solid line and projected as a dashed one with a vertical break, so a projection cannot be mistaken for data. Every `run` also returns a `reverse` block when the user supplies a target.

## Charts · المخططات

`svgLine()` in `ui.js` is about 60 lines: it computes the domain, draws gridlines, picks ~6 evenly spaced x labels from the actual points, draws one `<path>` per series, breaks the path where a value is missing, and marks the measured/projected break. `sparkline()` is the 150×34 version used inside analysis cards. Both are hand-written SVG; there is no chart library.

## Rebuild · إعادة البناء

```bash
python3 build/build_snapshot.py     # raw chunks -> snapshot.json, quality.json
python3 build/make.py               # -> out/giews-food-prices.html
```

## Re-verify · إعادة التحقق

```bash
python3 verify/verify.py            # independent figures -> expected.json
node verify/compare.js              # app in Chrome vs expected.json -> verify-report.json
node verify/selftest.js             # every control, both languages -> selftest-report.json
```

`verify/cdp.js` launches Chrome with `--headless=new --remote-debugging-port` and speaks the DevTools Protocol over node's built-in `WebSocket`. It captures `Runtime.exceptionThrown`, `console.error` and `Log.entryAdded`, which is how "zero JavaScript errors" is measured rather than assumed.

## Conventions worth knowing · أعراف مهمة

- `pct(from, to)` returns `(to / from − 1) × 100`. It was once the other way round; the independent verifier caught it (see LOG.md §5).
- `fieldFor(s)` returns `'real'` when the series has deflated values and `'local'` otherwise. Every card prints its basis.
- `pickSeries(iso, cm)` prefers the national-average series, then the longest market series. Nothing is averaged across markets.
- Number formatting is `num()` (thousands separators, fixed decimals); `isoNum()` wraps a numeric string in a `dir="ltr"` span so a `+` does not jump to the wrong side in Arabic.
