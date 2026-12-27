# أسعار الغذاء والإنذار المبكر — FAO GIEWS · Food prices and early warning

**أسئلة يجيبها:** أي المحاصيل قفز سعرها؟ وأين يظهر الإنذار المبكر قبل الأزمة؟
**Questions it answers:** Which commodities jumped in price, and where does early warning appear before the crisis?

> **البيانات غير مضمّنة في هذا المستودع** — ترخيص المصدر لا يسمح بإعادة توزيع البيانات. الكود وسكربتات البناء والتحليلات موجودة كاملة، وطريقة تنزيل البيانات من المصدر مشروحة في قسم تحديث البيانات أدناه.
> **The data is not included in this repository** — the source licence does not permit redistribution. The code, build scripts and analyses are complete; how to fetch the data yourself is described in the data-refresh section below.


![لقطة من البرنامج / Screenshot](shots/en-overview.png)


**الملف الذي تفتحه:** `giews-food-prices.html` — انقر عليه نقرًا مزدوجًا. يعمل بلا إنترنت، ولا يجري أي اتصال شبكي أثناء التشغيل.

**The file you open:** `giews-food-prices.html` — double-click it. It runs fully offline with no network calls at runtime.

---

## العربية

### ما هذا؟
تطبيق واحد يحمل لقطة كاملة من بيانات أسعار الغذاء والإنذار المبكر لمنظمة الأغذية والزراعة (FAO GIEWS — أداة FPMA)، ويحللها: **135 تحليلًا مرقمًا**، و**5 محاكاة** كل واحدة بحساب عكسي، وست شاشات (نظرة عامة، السلاسل، المقارنة، المحاكاة، التحليلات المرقمة، المصادر والمنهجية).

### ما داخل اللقطة
- **1,217 سلسلة** شهرية: 1,127 سلسلة محلية لـ**23 بلدًا** + 90 سلسلة دولية للمقارنة.
- **166,538 نقطة سعرية شهرية** منشورة، من يناير 1987 إلى نوفمبر 2026.
- مصر أولًا: كل سلع الجهاز المركزي للتعبئة العامة والإحصاء الست عشرة.
- ثم السعودية والأردن ولبنان وسوريا والعراق وفلسطين وإسرائيل واليمن، وشمال أفريقيا والساحل (ليبيا، تونس، الجزائر، تشاد، موريتانيا)، ووادي النيل والقرن (السودان، جنوب السودان، إثيوبيا، جيبوتي، الصومال، كينيا)، وتركيا وجنوب أفريقيا وقبرص.
- **المغرب غير موجود في المصدر**، فلا تحليل له، ولم يُستخدم ناشر بديل.

### الشاشات
1. **نظرة عامة** — الأرقام الكبيرة، جدول مصر كاملًا، مؤشر السعر الحقيقي، وجدول الإنذار المبكر لكل بلد.
2. **السلاسل** — اختر بلدًا وسلعة وسوقًا وأساس السعر (اسمي / حقيقي / دولار)، مع جدول كل شهر منشور والفجوات المذكورة بالاسم.
3. **المقارنة** — السلعة نفسها في عدة بلدان، مفهرسة على 100، مع جدول دولار/كيلوغرام.
4. **المحاكاة** — سلة الغذاء، تمرير سعر الصرف، مشغّل الإنذار، الإسقاط الموسمي، تكافؤ الاستيراد.
5. **التحليلات المرقمة** — 135 تحليلًا في ثمانية أقسام، كل واحد برقمه ومعادلته بالأرقام المعوّضة وافتراضه وخلاصته.
6. **المصادر والمنهجية** — الترخيص الدقيق، مسار الواجهة المستخدم وتاريخه، عشر قواعد منهجية، جدول التغطية، وسجل جودة البيانات.

كل شاشة وكل مخطط وكل جدول وكل مجموعة أدوات تحمل **شرحًا مبسطًا** مطويًا: ما يقيسه، وتشبيه من الحياة، ومن أين تأتي الأرقام، ولماذا يهم.

### اللغة
عربي وإنجليزي كاملان، مع دعم كامل للكتابة من اليمين إلى اليسار. زر `EN / عربي` في الأعلى يبدّل اللغة، وقائمة `Default` تحفظ اللغة الافتراضية عند الفتح في المرة القادمة.

### الترخيص
البيانات بترخيص **CC BY-NC-SA 4.0** (نسب المصنف — غير تجاري — الترخيص بالمثل). **الاستخدام التجاري ممنوع** بدون إذن من المنظمة (copyright@fao.org). التفاصيل كاملة داخل التطبيق في شاشة المصادر.

### التحقق قبل التسليم
- **39 من 39 رقمًا** أعاد سكربت مستقل حسابها من بيانات الواجهة الخام دون مشاركة أي سطر برمجي مع التطبيق، ثم قارنها بما يعرضه الصفحة في متصفح حقيقي: **39/39 مطابقة**.
- اختبار ذاتي: 1,193 نقرة على كل شاشة وكل عنصر تحكم وكل تحليل في اللغتين — **صفر أخطاء JavaScript**.
- مراجعة بصرية لكل شاشة بلقطات شاشة حقيقية (مجلد `screenshots/`).

---

## English

### What this is
One self-contained app holding a complete snapshot of FAO GIEWS food price and early-warning data (the FPMA tool) and analysing it: **135 numbered analyses**, **5 simulations** each with a reverse calculation, and six screens (overview, series, comparison, simulation, numbered analyses, sources and method).

### What is inside the snapshot
- **1,217 monthly series**: 1,127 domestic series across **23 countries**, plus 90 international benchmark series.
- **166,538 published monthly price points**, January 1987 to November 2026.
- Egypt first: all sixteen CAPMAS national-average series.
- Then Saudi Arabia, Jordan, Lebanon, Syria, Iraq, Palestine, Israel, Yemen; North Africa and the Sahel (Libya, Tunisia, Algeria, Chad, Mauritania); the Nile valley and the Horn (Sudan, South Sudan, Ethiopia, Djibouti, Somalia, Kenya); Türkiye, South Africa and Cyprus.
- **Morocco is not in the source**, so it has no analysis here, and no substitute publisher was used.

### Screens
1. **Overview** — headline counts, the full Egypt table, a real price index, and an early-warning table by country.
2. **Series** — pick a country, commodity, market and price basis (nominal, real, US dollars), with every published month listed and gaps named.
3. **Comparison** — the same commodity across countries, indexed to 100, with a US-dollar-per-kilogram table.
4. **Simulation** — staple basket, exchange-rate pass-through, early-warning trigger, seasonal projection, import parity.
5. **Numbered analyses** — 135 analyses in eight sections, each with its figure, its formula with the numbers substituted, its assumption and its conclusion.
6. **Sources and method** — the exact licence, the exact API path and date, ten method rules, a coverage table and the data-quality log.

Every screen, chart, table and control carries a collapsed **plain explanation**: what it measures, an everyday analogy, where the numbers come from, and why it matters.

### Language
Full Arabic and English with full right-to-left support. The `EN / عربي` buttons switch language; the `Default` menu stores the language the app opens in.

### Licence
The data is **CC BY-NC-SA 4.0** (attribution, non-commercial, share-alike). **Commercial use is not permitted** without FAO's permission (copyright@fao.org). The full wording is inside the app on the sources screen.

### Verification before delivery
- **39 of 39 figures** were recomputed by an independent script from the raw API responses sharing no code with the app, then compared with what the rendered page prints in a real browser: **39/39 matched**.
- Self-test: 1,193 clicks across every screen, control and analysis in both languages — **zero JavaScript errors**.
- Visual review of every screen from real screenshots (in `screenshots/`).

---

## Files · الملفات

| File | What it is | ما هو |
|---|---|---|
| `giews-food-prices.html` | The app. One file, offline. | التطبيق. ملف واحد يعمل بلا إنترنت. |
| `giews-source.zip` | Raw API responses, derived CSVs and every build script. | استجابات الواجهة الخام، والملفات المشتقة، وكل سكربتات البناء. |
| `README.md` | This file. | هذا الملف. |
| `LOG.md` | Build log: what was pulled, when, what broke, what was fixed. | سجل البناء: ما سُحب ومتى وما تعطّل وما أُصلح. |
| `CODE-GUIDE.md` | How the code is organised and how to rebuild and re-verify. | كيف ينظّم الكود وكيف يُعاد بناؤه والتحقق منه. |
| `screenshots/` | Real screenshots of every screen, in both languages. | لقطات حقيقية لكل شاشة باللغتين. |

## لينكس / Linux

```bash
bash run.sh
```

البيانات غير مضمّنة هنا، فالسكربت يتأكد من بايثون ويترجم سكربتات البناء ويطبع أمر البناء `python3 make.py` بعد تنزيل البيانات من المصدر.

```bash
bash run.sh
```

The data is not included, so the script checks python3, compiles the build scripts and prints the build command `python3 make.py` to run after fetching the data from the source.
