# Diamond price site

A small site for the round-diamond price study. It explains the data, shows how the models compared, and prices a stone from carat, cut, color, and clarity.

The calculator uses a gradient boosting model trained without the millimeter measurements. Those three columns mostly repeat carat, and a buyer usually does not have them. The comparison table on the site still includes the full model.

The saved model was fit with scikit-learn 1.4.2. Keep that version in `requirements.txt`. A newer scikit-learn can refuse to open the file.

## Run it on your computer

1. Install Python 3.11 or newer.
2. Open a terminal in this folder.
3. Create a virtual environment and install the libraries:

```
python -m venv .venv
```

Windows:

```
.venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Mac or Linux:

```
source .venv/bin/activate
pip install -r requirements.txt
python app.py
```

4. Open http://127.0.0.1:5000

## Put it on Render

1. Push this `web` folder to GitHub. Include the `model` folder. Without `estimator.joblib` the calculator has nothing to load.
2. On render.com, create a Web Service from that repository.
3. If the repository is the whole project, set the root directory to `web`.
4. Build command: `pip install -r requirements.txt`
5. Start command: `gunicorn app:app --bind 0.0.0.0:$PORT`

Render’s free instance sleeps when nobody is using it. The first visit after a nap takes a few seconds.

## Rebuild the numbers

From the project root, not from this folder:

```
python analysis/run_study.py
```

That rereads `analysis/diamonds.csv`, refits every model, and overwrites `data/results.json`, the figures, and `model/estimator.joblib`. It takes a while. The split seed is 559.
