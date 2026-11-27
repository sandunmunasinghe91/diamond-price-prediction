# Diamond Price Reference — CS 559

A professional Next.js web application for the round-diamond price regression study. It explains the data, compares seven regression models with interactive charts, and includes a calculator that prices a stone from carat, cut, color, and clarity.

Built with Next.js 16, TypeScript, Tailwind CSS, and Recharts. The prediction calculator uses a gradient boosting model (scikit-learn) trained without millimeter measurements, since a buyer rarely has those in front of them.

## Prerequisites

- **Node.js** 20.9 or newer
- **Python** 3.9 or newer
- **npm** (comes with Node.js)

## Setup

### 1. Install Node.js dependencies

```bash
cd diamond-price
npm install
```

### 2. Create the Python virtual environment and install dependencies

```bash
python3 -m venv venv
source venv/bin/activate        # Mac / Linux
# venv\Scripts\activate          # Windows
pip install scikit-learn==1.4.2 pandas==2.2.2 joblib numpy
```

The prediction API route calls `venv/bin/python3` directly, so you do not need to activate the environment before starting the dev server.

### 3. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project structure

```
diamond-price/
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Root layout with Google Fonts
│   │   ├── page.tsx            # Main page composing all sections
│   │   ├── globals.css         # Tailwind theme tokens
│   │   └── api/predict/
│   │       └── route.ts        # POST endpoint — calls predict.py
│   ├── components/
│   │   ├── Navbar.tsx           # Sticky nav with mobile menu
│   │   ├── Hero.tsx             # Headline, stat cards, CTAs
│   │   ├── Question.tsx         # Research question section
│   │   ├── DataSection.tsx      # Dataset description, figures, grade cards
│   │   ├── Method.tsx           # Methodology writeup
│   │   ├── Results.tsx          # Model comparison table and charts
│   │   ├── ResultsCharts.tsx    # Interactive RMSE and error-band charts
│   │   ├── GradeEffects.tsx     # Grade effect analysis
│   │   ├── GradeEffectsChart.tsx# Interactive cut/color/clarity line charts
│   │   ├── Calculator.tsx       # Price prediction form with presets
│   │   ├── Limits.tsx           # Caveats section
│   │   └── Footer.tsx           # Attribution and data source
│   ├── data/
│   │   └── results.json        # Pre-computed model results
│   └── lib/
│       ├── data.ts             # Typed access to results.json
│       └── format.ts           # Currency and number formatters
├── model/
│   └── estimator.joblib        # Trained gradient boosting model
├── predict.py                  # Python prediction script (called by API)
├── public/figures/             # Static chart images from analysis
├── venv/                       # Python virtual environment
├── package.json
├── next.config.ts
└── tsconfig.json
```

## Production build

```bash
npm run build
npm start
```

## Rebuild the model and data

From the project root (one level up), not from this folder:

```bash
python analysis/run_study.py
```

That rereads `analysis/diamonds.csv`, refits every model, and overwrites `data/results.json`, the figures, and `model/estimator.joblib`. The split seed is 559.

## Data source

[Diamonds dataset on Kaggle](https://www.kaggle.com/datasets/shivam2503/diamonds) — the same table that ships with ggplot2. 53,917 round stones after cleaning.

## Authors

Sandun Munasinghe and Om Jethva, Department of Computer Science, Stevens Institute of Technology.
