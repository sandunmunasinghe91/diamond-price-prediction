# Diamond Price Prediction

A regression study on 53,917 round diamonds from the Kaggle/ggplot2 diamonds dataset, plus an interactive web app that prices a stone from its carat, cut, color, and clarity.

Built for **CS 559** at Stevens Institute of Technology.

## Results

Seven models were compared on the same 80/20 split (seed 559). Random forest and gradient boosting lead, with the forest kept as the final model (RMSE $551, MAE $273, MAPE 6.6%).

| Model | RMSE | MAE | MAPE | R² |
|---|---|---|---|---|
| Gradient boosting | $540 | $282 | 7.6% | 0.982 |
| **Random forest** | **$551** | **$273** | **6.6%** | **0.981** |
| Decision tree | $610 | $311 | 7.8% | 0.976 |
| k-nearest neighbors | $677 | $353 | 10.0% | 0.971 |
| Log-log linear | $906 | $416 | 10.5% | 0.948 |
| Linear regression | $1,136 | $742 | 38.3% | 0.918 |
| Ridge regression | $1,136 | $742 | 38.3% | 0.918 |

## Project structure

```
analysis/           Python study pipeline and dataset
  run_study.py      Fits all models, writes results and figures
  diamonds.csv      Kaggle diamonds dataset (53,940 rows)

web/                Next.js 16 interactive site
  src/              React components, API route, data
  model/            Trained gradient boosting model (.joblib)
  predict.py        Prediction script called by the API
  public/figures/   Static chart images

docs/               LaTeX paper and proposal PDF
archive/flask-app/  Earlier Flask prototype
```

## Run the web app locally

```bash
cd web
python3 -m venv venv
source venv/bin/activate
pip install scikit-learn pandas joblib

npm install
npm run dev
```

Open http://localhost:3000. The calculator calls a Python prediction script through a Next.js API route.

## Rerun the analysis

```bash
python analysis/run_study.py
```

This rereads `analysis/diamonds.csv`, refits every model, and overwrites `web/src/data/results.json`, the figures, and `web/model/estimator.joblib`. The split seed is 559.

## Authors

Sandun Munasinghe and Om Jethva, Department of Computer Science, Stevens Institute of Technology.
