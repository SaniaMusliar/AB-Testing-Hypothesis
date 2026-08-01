# A/B Testing & Statistical Hypothesis Analytics Platform

A full-stack A/B testing platform that combines **AI-powered automated experiment recommendations** with **fully customizable manual analysis** for structured business datasets.

Upload any CSV/ZIP file and get honest, explainable statistical insights — or configure your own experiments with complete control over grouping strategies, metrics, and statistical tests.

---

## Key Features

- **AI Recommendation** — automatically profiles your dataset and recommends the most statistically valid A/B test
- **Custom Analysis** — full control over grouping variables, outcomes, tests, confidence levels, and hypotheses
- **Sample Analysis (Tabbed)** — Amazon, Instacart, and RetailRocket demo datasets in a single tabbed view
- **Statistical Guide** — built-in educational resource explaining A/B testing concepts and platform usage
- **Interactive Reports** — HTML reports with hoverable graphs, plus JSON exports for further analysis
- **IEEE-Ready Chart Export** — download every chart on a page as high-resolution, captioned PNGs in a single ZIP (Times New Roman captions, 3x pixel density)
- **Site-Wide Light/Dark Theme** — persists across all pages via `localStorage`
- **Structure-First Engine** — recommends experiments based on data structure, not keyword matching
- **Honest Failure** — explicitly says "A/B testing not recommended" when no meaningful experiment exists

---

## Architecture

```
ab-testing-dashboard/
├── backend/
│   ├── app.py                          # Flask app, 2GB upload limit
│   ├── requirements.txt                # Python dependencies (incl. gunicorn, flask-cors)
│   ├── analytics/
│   │   ├── amazon_analytics.py         # Original Amazon dataset (unchanged)
│   │   ├── instacart_analytics.py      # Original Instacart dataset (unchanged)
│   │   ├── retailrocket_analytics.py   # Original RetailRocket dataset (unchanged)
│   │   └── dynamic_analytics.py        # Universal engine (AI + Custom)
│   ├── routes/
│   │   ├── dataset_routes.py           # Upload / status / ab-test / custom-ab-test
│   │   └── overview_routes.py          # Dashboard stats
│   └── storage/
│       └── registry.py                 # SQLite dataset registry
├── frontend/
│   ├── src/
│   │   ├── App.tsx                     # React router + global theme context
│   │   ├── api/
│   │   │   ├── client.ts               # Axios instance (VITE_API_URL-based)
│   │   │   └── chartDownload.ts        # ZIP/PNG export utility (html-to-image + JSZip)
│   │   ├── components/
│   │   │   ├── Sidebar.tsx             # Navigation (lucide-react icons) + theme toggle
│   │   │   └── UI.tsx                  # Reusable components (charts, cards, DataAttribution)
│   │   └── pages/
│   │       ├── HomePage.tsx            # Dataset grid + upload CTA
│   │       ├── SampleAnalysisPage.tsx  # Tabbed Amazon / Instacart / RetailRocket view
│   │       ├── DatasetResultPage.tsx   # AI + Custom analysis results (tabs)
│   │       ├── StatisticalGuidePage.tsx # Educational resource
│   │       └── UploadPage.tsx          # File upload with progress
│   └── package.json
└── README.md
```

---

## Two Analysis Modes

### 1. AI Recommendation (Automated)

The system automatically:

1. Profiles all columns (identifies outcomes, dimensions, identifiers)
2. Scores all valid group × metric combinations (~100-point scoring system)
3. Selects the highest-ranked experiment
4. Generates business questions, hypotheses, and recommendations
5. Runs the appropriate statistical test (Welch, Student, Mann-Whitney, or Proportion Z)

**Best for:** quick insights, exploratory analysis, users unfamiliar with statistics.

### 2. Custom Analysis (Manual)

Users have complete control over:

- **Grouping variable** — any column or derived metric
- **Grouping strategy** — existing categories, median/mean/quantile split, or manual rules
- **Manual rules** — custom expressions (e.g. `Score <= 3`, `Score >= 4`)
- **Outcome variable** — any numeric or binary column, or a derived metric
- **Derived metric** — create new metrics (e.g. `Clicks / Impressions`)
- **Statistical test** — Auto, Welch's t-test, Student's t-test, Mann-Whitney U, Proportion Z, or Chi-Square
- **Confidence level** — 90%, 95%, or 99%
- **Alternative hypothesis** — two-sided, greater, or less
- **Sample size** — full dataset or a custom sample

**Best for:** reproducing known analyses, testing specific hypotheses, advanced users.

---

## Recommendation Engine Philosophy

**Structure-first approach:** roughly 80% of the recommendation weight comes from structural signals (data type, variance, uniqueness, cardinality, distribution shape); only about 20% comes from column names, and only as a tiebreaker when structure alone is ambiguous.

**What gets recommended:**

- Business KPIs as outcomes (revenue, churn, ratings) — not identifiers (CustomerID, AccountNo)
- Demographics as groups (Country, Segment, Plan) — not reference codes (PostalCode, Phone)
- Operational metrics as outcomes (tenure, quantity) — not intermediate quantities (numerator/denominator)
- Derived ratios as outcomes (HelpfulnessRatio) — not demographics as outcomes (backwards causality)

**Confidence thresholds** are relative rather than fixed:

- A clear winner (score ≥35% of the maximum, clearly ahead of alternatives) → recommend it
- Several valid experiments (all scoring 35–50%) → recommend the best one
- Every experiment weak (all scoring below 35%) → report "A/B testing not recommended"

**Honesty guarantee:** if the engine can't confidently recommend a meaningful experiment, it explicitly says A/B testing isn't recommended, explains why in structural terms, and suggests alternatives (Custom Analysis, descriptive analytics, etc.). This is intentional — better to be honest than to recommend a meaningless experiment.

---

## Supported Datasets

**Best fits:**

- **Retail** — Revenue, Rating, Quantity grouped by Region, Category, or Plan → product performance, customer segments
- **E-commerce** — Basket Size, Conversion, AOV grouped by Campaign, Channel, or Cohort → marketing effectiveness, funnel analysis
- **Telecom** — Churn, Tenure, Charges grouped by Contract, InternetService, or PaymentMethod → churn prediction, service analysis
- **Banking** — Balance, Amount, Fee grouped by AccountType, Branch, or Product → transaction analysis, product performance
- **CRM** — LTV, Satisfaction, Engagement grouped by Segment, Tier, or Source → customer lifetime value, segmentation
- **Marketing** — CTR, Conversions, Spend grouped by Campaign, Audience, or Channel → campaign performance, channel comparison

**Poor fits** (will receive an honest "not recommended" message, with a reason):

- Pure ID/lookup tables — no numeric outcome column
- Unstructured text/NLP data — no tabular numeric/categorical structure
- Image, audio, or binary data — not tabular
- Time-series-only data — no natural grouping column
- Very small datasets (under ~100 rows) — no group split can meet minimum sample size

---

## API Surface

**Original fixed datasets:**

```
GET  /api/amazon/analysis
GET  /api/amazon/ab-test
GET  /api/instacart/analysis
GET  /api/instacart/ab-test
GET  /api/retailrocket/analysis
GET  /api/retailrocket/ab-test
GET  /api/overview/stats
```

**Dynamic (uploaded) datasets:**

```
POST   /api/datasets/upload              # multipart file upload → { dataset_id, status }
GET    /api/datasets/<id>/status         # { status: uploaded | processing | done | error }
GET    /api/datasets/<id>/ab-test        # AI Recommendation result
POST   /api/datasets/<id>/custom-ab-test # Custom Analysis result (body: config JSON)
GET    /api/datasets                     # list of all uploaded datasets
DELETE /api/datasets/<id>                # delete dataset and files
```

---

## Quick Start

### Backend (Python 3.10+)

```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

### Frontend (Node 18+)

```bash
cd frontend
npm install
npm run dev
```

### Environment Variables

Frontend (`frontend/.env`, not committed):
```
VITE_API_URL=http://localhost:5000
```

Backend (`backend/.env`, not committed):
```
SECRET_KEY=your-random-secret-here
```

### Access (local dev)

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`
- Statistical Guide: `http://localhost:5173/statistical-guide`
- Sample Analysis: `http://localhost:5173/comparison`
- Upload Dataset: `http://localhost:5173/upload`
- My Datasets: `http://localhost:5173/datasets`

---

## Statistical Tests Supported

- **Welch's t-test** — default for continuous outcomes; assumes independent groups (robust to unequal variances, needs roughly normal data or n > 30)
- **Student's t-test** — user-selected alternative when variances are equal; assumes normality and independent groups
- **Mann-Whitney U** — used for small samples (n < 30 per group); assumes independent groups with similarly shaped distributions
- **Two-Proportion Z-Test** — used for binary outcomes; needs at least 5 successes and 5 failures per group
- **Chi-Square Test** — user-selected for categorical outcomes; needs independent observations and expected frequency ≥ 5 per cell

**Test selection logic:** the user can choose "Auto" or a specific test. Auto mode checks outcome type, then sample size, then variance equality, and selects the appropriate test accordingly. Incompatible combinations (e.g. Chi-Square with a continuous outcome) are rejected.

---

## Statistical Guide

Accessible from the sidebar (**Statistical Guide**). Covers:

1. Platform workflow — AI Recommendation vs. Custom Analysis, and when to use each
2. Grouping strategies — all five strategies, explained with examples
3. Statistical tests — purpose, assumptions, formulas, and interpretation for each of the five tests above
4. Key concepts — 15 fundamentals (p-value, effect size, power, Type I/II errors, etc.)
5. Worked examples — Amazon Reviews, Telco Churn, Retail Sales, Bank Marketing
6. Quick reference — which test to choose, at a glance

**Purpose:** let users configure Custom Analysis correctly without needing outside research.

---

## Export & Reporting

**HTML report** — interactive (hoverable graphs), print-friendly, includes every analysis step, opens in a new tab.

**JSON export** — raw statistics (test results, confidence intervals, effect sizes), normal-curve coordinates for custom visualizations, column profiles, and the full candidate-experiments list.

**Chart ZIP export ("Download All Graphs")** — captures every chart on the current page as an individual, captioned PNG (Times New Roman caption, 3x pixel density for print/IEEE quality) and bundles them into a single ZIP. Exports run sequentially with per-chart error handling, so one failed capture doesn't block the rest.

**P-value display formatting:** very small values are shown as a `< 0.0001` floor rather than long decimals; mid-range tiny values switch to scientific notation (e.g. `2.34e-07`); values just above that switch back to a plain decimal (e.g. `0.00005`); ordinary values are shown to four decimal places (e.g. `0.0500`).

---

## Theming

Light and dark themes are controlled by a single React context in `App.tsx`, persisted to `localStorage`, and applied via a `data-theme` attribute on `<html>`. All colors are driven by CSS custom properties in `index.css` (`--bg-primary`, `--bg-card`, `--text-primary`, `--surface-sunken`, `--border-color`, etc.) so both themes stay in sync automatically as components are added.

Figure/chart cards use Times New Roman (IEEE convention for figures and captions); all other UI text uses Inter.

---

## Deployment

- **Frontend** — Vercel (free tier): root directory `frontend`, framework preset Vite, env var `VITE_API_URL` pointing at the backend.
- **Backend** — Render (free tier): root directory `backend`, build `pip install -r requirements.txt`, start `gunicorn <module>:<app> --bind 0.0.0.0:$PORT`.
- CORS is restricted to the deployed frontend origin; `debug=False` and `MAX_CONTENT_LENGTH` are enforced in production.

---

## Data Attribution

This project uses the following third-party datasets for demonstration purposes only (Sample Analysis section). No affiliation with the respective companies is implied.

- **Amazon Fine Food Reviews** — sourced via Kaggle / Stanford SNAP
- **Instacart Market Basket Analysis** — "The Instacart Online Grocery Shopping Dataset 2017," sourced via Kaggle
- **RetailRocket E-Commerce Dataset** — anonymized behavioral data, sourced via Kaggle

All product names, logos, and brand names are the property of their respective owners. Verify current license terms on each dataset's Kaggle page before redistribution.

---

## Design Philosophy

> The goal is not to build an AI that understands every dataset. The goal is to build a robust, explainable, trustworthy recommendation engine for common structured business datasets.

**Priorities, in order:**

1. Business meaning (structural analysis)
2. Statistical suitability (sample size, balance, effect size)
3. Interpretability (a clear business question)

**Honesty guarantee:** if the platform can't confidently recommend a meaningful experiment, it says so explicitly, with a clear structural explanation and alternative suggestions — rather than forcing a result.

---

## Version History

- **1.0** — Original: three fixed datasets only
- **2.0** — Phase 1: dataset upload + AI Recommendation
- **3.0** — Phase 2: Custom Analysis, manual groups, derived metrics
- **4.0** — Phase 3: Statistical Guide, HTML/JSON export, suitability assessment
- **4.1** — Structure-first recommendation, honest failure messaging, binary-outcome fix
- **5.0** — Current: site-wide theme system, tabbed Sample Analysis page, IEEE-quality ZIP chart export, responsive layout audit, dataset attribution

---

## Acknowledgments

Built with SciPy and StatsModels for statistical methods, React/Tailwind/Recharts for the frontend, and Pandas/NumPy on the backend — inspired by traditional A/B testing platforms, adapted here for universal dataset support.

---

## License

© 2026 Sania Musliar, Vishakha Talele, Navya Roshni, Sneha Nadar. All Rights Reserved.

This software is proprietary and confidential. Unauthorized copying, distribution, or use is strictly prohibited.