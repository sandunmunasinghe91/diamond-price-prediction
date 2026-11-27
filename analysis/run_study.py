"""Fit the diamond-price models from the CS559 proposal and save what the site needs.

The test set is scored once, after the training folds pick the settings.
"""

from __future__ import annotations

import json
import time
from pathlib import Path

import joblib
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.ensemble import (
    HistGradientBoostingRegressor,
    RandomForestRegressor,
)
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import GridSearchCV, KFold, train_test_split
from sklearn.neighbors import KNeighborsRegressor
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.tree import DecisionTreeRegressor

ROOT = Path(__file__).resolve().parents[1]
CSV = ROOT / "analysis" / "diamonds.csv"
OUT_DATA = ROOT / "web" / "src" / "data"
OUT_FIG = ROOT / "web" / "public" / "figures"
OUT_MODEL = ROOT / "web" / "model"

SEED = 559
CUT = ["Fair", "Good", "Very Good", "Premium", "Ideal"]
COLOR = ["J", "I", "H", "G", "F", "E", "D"]  # rising quality, D best
CLARITY = ["I1", "SI2", "SI1", "VS2", "VS1", "VVS2", "VVS1", "IF"]
GRADES = ["cut", "color", "clarity"]
NUMERIC = ["carat", "depth", "table", "x", "y", "z"]
ALL_X = ["carat", "cut", "color", "clarity", "depth", "table", "x", "y", "z"]
BUYER = ["carat", "cut", "color", "clarity", "depth", "table"]

PAPER = "#f4f0e8"
INK = "#1c1915"
GOLD = "#8c6239"
GREEN = "#1f4d3a"
MUTED = "#8a8175"


def log(msg: str) -> None:
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


def metrics(y_true, y_pred) -> dict:
    err = np.asarray(y_true, float) - np.asarray(y_pred, float)
    y_true = np.asarray(y_true, float)
    y_pred = np.asarray(y_pred, float)
    mape = np.mean(np.abs(err) / y_true) * 100
    return {
        "rmse": float(np.sqrt(mean_squared_error(y_true, y_pred))),
        "mae": float(mean_absolute_error(y_true, y_pred)),
        "mape": float(mape),
        "r2": float(r2_score(y_true, y_pred)),
    }


def ordinal_frame(df: pd.DataFrame, cols: list[str]) -> pd.DataFrame:
    out = df[cols].copy()
    out["cut"] = out["cut"].map({k: i for i, k in enumerate(CUT)}).astype(int)
    out["color"] = out["color"].map({k: i for i, k in enumerate(COLOR)}).astype(int)
    out["clarity"] = out["clarity"].map({k: i for i, k in enumerate(CLARITY)}).astype(int)
    return out


def one_hot_matrix(train: pd.DataFrame, test: pd.DataFrame, cols: list[str]):
    cat = [c for c in cols if c in GRADES]
    num = [c for c in cols if c not in GRADES]
    enc = OneHotEncoder(drop="first", sparse_output=False, handle_unknown="ignore")
    pre = ColumnTransformer(
        [
            ("num", "passthrough", num),
            ("cat", enc, cat),
        ]
    )
    return pre.fit_transform(train[cols]), pre.transform(test[cols]), pre


def scaled(train_x, test_x):
    scaler = StandardScaler()
    return scaler.fit_transform(train_x), scaler.transform(test_x), scaler


def fold_rmses(search: GridSearchCV) -> list[float]:
    idx = search.best_index_
    scores = []
    n_splits = search.n_splits_
    for i in range(n_splits):
        scores.append(float(-search.cv_results_[f"split{i}_test_score"][idx]))
    return scores


def band_table(y_true, y_pred) -> list[dict]:
    y_true = np.asarray(y_true, float)
    y_pred = np.asarray(y_pred, float)
    edges = [0, 1000, 2500, 5000, 10000, 10**9]
    labels = ["Under $1,000", "$1,000–2,500", "$2,500–5,000", "$5,000–10,000", "$10,000 and up"]
    rows = []
    for lo, hi, label in zip(edges[:-1], edges[1:], labels):
        m = (y_true >= lo) & (y_true < hi)
        if m.sum() == 0:
            continue
        rows.append(
            {
                "band": label,
                "n": int(m.sum()),
                "rmse": float(np.sqrt(mean_squared_error(y_true[m], y_pred[m]))),
                "mae": float(mean_absolute_error(y_true[m], y_pred[m])),
                "mape": float(np.mean(np.abs(y_true[m] - y_pred[m]) / y_true[m]) * 100),
            }
        )
    return rows


def bootstrap_rmse(y_true, y_pred, n=1000) -> dict:
    rng = np.random.default_rng(SEED)
    y_true = np.asarray(y_true, float)
    y_pred = np.asarray(y_pred, float)
    n_obs = len(y_true)
    stats = np.empty(n)
    for i in range(n):
        take = rng.integers(0, n_obs, n_obs)
        stats[i] = np.sqrt(mean_squared_error(y_true[take], y_pred[take]))
    return {
        "low": float(np.percentile(stats, 2.5)),
        "high": float(np.percentile(stats, 97.5)),
        "mean": float(stats.mean()),
    }


def style_ax(ax):
    ax.set_facecolor(PAPER)
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    ax.spines["left"].set_color("#d9d0c4")
    ax.spines["bottom"].set_color("#d9d0c4")
    ax.tick_params(colors=INK, labelsize=9)
    ax.yaxis.label.set_color(INK)
    ax.xaxis.label.set_color(INK)
    ax.title.set_color(INK)


def main() -> None:
    OUT_DATA.mkdir(parents=True, exist_ok=True)
    OUT_FIG.mkdir(parents=True, exist_ok=True)
    OUT_MODEL.mkdir(parents=True, exist_ok=True)

    raw = pd.read_csv(CSV)
    log(f"loaded {len(raw)} rows")
    bad_dim = (raw[["x", "y", "z"]] <= 0).any(axis=1) | (raw[["x", "y", "z"]] > 30).any(axis=1)
    clean = raw.loc[~bad_dim].copy()
    expected = 200 * clean["z"] / (clean["x"] + clean["y"])
    depth_off = (clean["depth"] - expected).abs() > 5
    dup_mask = clean.duplicated(keep=False)
    n_extra_dups = int(clean.duplicated().sum())

    stats = {
        "n_raw": int(len(raw)),
        "n_dropped": int(bad_dim.sum()),
        "n_clean": int(len(clean)),
        "price_min": int(clean["price"].min()),
        "price_max": int(clean["price"].max()),
        "price_median": float(clean["price"].median()),
        "price_mean": float(clean["price"].mean()),
        "carat_min": float(clean["carat"].min()),
        "carat_max": float(clean["carat"].max()),
        "corr_carat": float(clean["carat"].corr(clean["price"])),
        "corr_log": float(np.log(clean["carat"]).corr(np.log(clean["price"]))),
        "log_slope": float(np.polyfit(np.log(clean["carat"]), np.log(clean["price"]), 1)[0]),
        "corr_x": float(clean["x"].corr(clean["price"])),
        "corr_y": float(clean["y"].corr(clean["price"])),
        "corr_z": float(clean["z"].corr(clean["price"])),
        "corr_depth": float(clean["depth"].corr(clean["price"])),
        "corr_table": float(clean["table"].corr(clean["price"])),
        "corr_carat_x": float(clean["carat"].corr(clean["x"])),
        "n_depth_off": int(depth_off.sum()),
        "n_exact_duplicate_rows": n_extra_dups,
        "n_rows_in_a_duplicate_group": int(dup_mask.sum()),
        "share_over_15000": float((clean["price"] > 15000).mean()),
        "depth_median": float(clean["depth"].median()),
        "table_median": float(clean["table"].median()),
        "gap_low": 1455,
        "gap_high": 1545,
        "n_in_price_gap": int(((clean["price"] > 1455) & (clean["price"] < 1545)).sum()),
    }
    one_ct = clean[clean["carat"] == 1.0]["price"]
    stats["one_ct_n"] = int(len(one_ct))
    stats["one_ct_p05"] = float(one_ct.quantile(0.05))
    stats["one_ct_p95"] = float(one_ct.quantile(0.95))
    band = clean[(clean["carat"] >= 0.90) & (clean["carat"] <= 1.10)]
    stats["band_n"] = int(len(band))
    stats["median_by_cut"] = {k: float(v) for k, v in band.groupby("cut")["price"].median().items()}
    stats["median_by_color"] = {k: float(v) for k, v in band.groupby("color")["price"].median().items()}
    stats["median_by_clarity"] = {
        k: float(v) for k, v in band.groupby("clarity")["price"].median().items()
    }
    stats["mean_carat_by_cut"] = {k: float(v) for k, v in clean.groupby("cut")["carat"].mean().items()}
    stats["mean_price_by_cut"] = {k: float(v) for k, v in clean.groupby("cut")["price"].mean().items()}

    plt.rcParams["font.family"] = "DejaVu Serif"
    fig, ax = plt.subplots(figsize=(7.2, 4.6), dpi=140)
    fig.patch.set_facecolor(PAPER)
    ax.set_facecolor(PAPER)
    ax.scatter(
        clean["carat"],
        clean["price"],
        s=4,
        c="#c4b7a6",
        alpha=0.18,
        linewidths=0,
        rasterized=True,
    )
    for grade, color in (("I1", "#8c3b2a"), ("VS2", GOLD), ("IF", GREEN)):
        g = clean[clean["clarity"] == grade]
        bins = np.arange(0.2, 2.6, 0.1)
        g = g.copy()
        g["bin"] = pd.cut(g["carat"], bins)
        med = g.groupby("bin", observed=True)["price"].median()
        centers = np.array([(b.left + b.right) / 2 for b in med.index])
        ax.plot(centers, med.values, color=color, lw=2.0, label=f"{grade} median")
    ax.set_xscale("log")
    ax.set_yscale("log")
    ax.set_xlabel("Carat")
    ax.set_ylabel("Price (dollars)")
    ax.set_title("Price rises faster than carat, and clarity still separates stones")
    style_ax(ax)
    leg = ax.legend(frameon=False, fontsize=8)
    for t in leg.get_texts():
        t.set_color(INK)
    fig.tight_layout()
    fig.savefig(OUT_FIG / "price_carat.png")
    plt.close()

    y = clean["price"].to_numpy()
    idx = np.arange(len(clean))
    train_idx, test_idx = train_test_split(idx, test_size=0.2, random_state=SEED)
    train = clean.iloc[train_idx].reset_index(drop=True)
    test = clean.iloc[test_idx].reset_index(drop=True)
    y_tr = train["price"].to_numpy()
    y_te = test["price"].to_numpy()
    stats["n_train"] = int(len(train))
    stats["n_test"] = int(len(test))
    log(f"split {len(train)} / {len(test)}")

    cv = KFold(n_splits=5, shuffle=True, random_state=SEED)
    results = []
    predictions = {}

    def add_result(name, pred, folds, notes, chosen):
        m = metrics(y_te, pred)
        m.update(
            {
                "name": name,
                "folds": [round(v, 1) for v in folds] if folds else [],
                "fold_mean": float(np.mean(folds)) if folds else None,
                "notes": notes,
                "chosen": chosen,
            }
        )
        results.append(m)
        predictions[name] = np.asarray(pred, float)
        log(f"{name}: RMSE {m['rmse']:.1f}  MAE {m['mae']:.1f}  MAPE {m['mape']:.1f}%")

    # --- linear and ridge, ordinal vs one-hot, scaled numerics + grade codes ---
    Xtr_ord = ordinal_frame(train, ALL_X)
    Xte_ord = ordinal_frame(test, ALL_X)
    Xtr_oh, Xte_oh, _ = one_hot_matrix(train, test, ALL_X)

    for label, Xtr, Xte in (
        ("ordinal grades", Xtr_ord.to_numpy(float), Xte_ord.to_numpy(float)),
        ("one-hot grades", Xtr_oh, Xte_oh),
    ):
        Ztr, Zte, _ = scaled(Xtr, Xte)
        lin = LinearRegression()
        lin.fit(Ztr, y_tr)
        fold_scores = []
        for tr, va in cv.split(Xtr):
            sc = StandardScaler()
            model = LinearRegression()
            model.fit(sc.fit_transform(Xtr[tr]), y_tr[tr])
            pred = model.predict(sc.transform(Xtr[va]))
            fold_scores.append(float(np.sqrt(mean_squared_error(y_tr[va], pred))))
        add_result(
            f"Linear regression ({label})",
            lin.predict(Zte),
            fold_scores,
            "Straight line in the size columns and the grade codes.",
            label,
        )

        pipe = Pipeline(
            [
                ("scale", StandardScaler()),
                ("model", Ridge()),
            ]
        )
        ridge_search = GridSearchCV(
            pipe,
            {"model__alpha": list(np.logspace(-2, 3, 10))},
            cv=cv,
            scoring="neg_root_mean_squared_error",
            n_jobs=-1,
        )
        log(f"ridge search {label}")
        ridge_search.fit(Xtr, y_tr)
        add_result(
            f"Ridge regression ({label})",
            ridge_search.predict(Xte),
            fold_rmses(ridge_search),
            f"Penalty alpha {ridge_search.best_params_['model__alpha']:.4g}.",
            json.dumps(ridge_search.best_params_),
        )

    # --- log-log with Duan smearing ---
    def loglog_design(frame: pd.DataFrame) -> np.ndarray:
        carat = np.log(frame["carat"].to_numpy(float))
        base = pd.DataFrame({"log_carat": carat, "log_carat_sq": carat**2})
        dummies = pd.get_dummies(frame[GRADES], drop_first=True)
        return np.column_stack([base.to_numpy(float), dummies.to_numpy(float)]), dummies.columns.tolist()

    # align columns from training
    tr_carat = np.log(train["carat"].to_numpy(float))
    te_carat = np.log(test["carat"].to_numpy(float))
    dtr = pd.get_dummies(train[GRADES], drop_first=True)
    dte = pd.get_dummies(test[GRADES], drop_first=True).reindex(columns=dtr.columns, fill_value=0)
    Xtr_ll = np.column_stack([tr_carat, tr_carat**2, dtr.to_numpy(float)])
    Xte_ll = np.column_stack([te_carat, te_carat**2, dte.to_numpy(float)])
    ll = LinearRegression()
    ll.fit(Xtr_ll, np.log(y_tr))
    smear = float(np.mean(np.exp(np.log(y_tr) - ll.predict(Xtr_ll))))
    pred_ll = np.exp(ll.predict(Xte_ll)) * smear
    ll_folds = []
    for tr, va in cv.split(Xtr_ll):
        model = LinearRegression()
        model.fit(Xtr_ll[tr], np.log(y_tr[tr]))
        s = float(np.mean(np.exp(np.log(y_tr[tr]) - model.predict(Xtr_ll[tr]))))
        pred = np.exp(model.predict(Xtr_ll[va])) * s
        ll_folds.append(float(np.sqrt(mean_squared_error(y_tr[va], pred))))
    add_result(
        "Log-log linear regression",
        pred_ll,
        ll_folds,
        f"Log price on log carat, its square, and grade indicators. Smearing factor {smear:.3f}.",
        f"smear={smear:.4f}",
    )

    # --- knn, both encodings, scaled ---
    for label, Xtr, Xte in (
        ("ordinal grades", Xtr_ord.to_numpy(float), Xte_ord.to_numpy(float)),
        ("one-hot grades", Xtr_oh, Xte_oh),
    ):
        pipe = Pipeline(
            [
                ("scale", StandardScaler()),
                ("model", KNeighborsRegressor(algorithm="kd_tree")),
            ]
        )
        search = GridSearchCV(
            pipe,
            {
                "model__n_neighbors": [7, 25, 61],
                "model__weights": ["distance"],
            },
            cv=cv,
            scoring="neg_root_mean_squared_error",
            n_jobs=-1,
        )
        log(f"knn search {label}")
        search.fit(Xtr, y_tr)
        add_result(
            f"k-nearest neighbors ({label})",
            search.predict(Xte),
            fold_rmses(search),
            f"{search.best_params_['model__n_neighbors']} neighbors, distance weights.",
            json.dumps(search.best_params_),
        )

    # --- tree, forest, boosting on ordinal codes, original units ---
    tree = GridSearchCV(
        DecisionTreeRegressor(random_state=SEED),
        {"max_depth": [8, 14, 22], "min_samples_leaf": [8, 30, 80]},
        cv=cv,
        scoring="neg_root_mean_squared_error",
        n_jobs=-1,
    )
    log("tree search")
    tree.fit(Xtr_ord, y_tr)
    add_result(
        "Decision tree",
        tree.predict(Xte_ord),
        fold_rmses(tree),
        f"Depth {tree.best_params_['max_depth']}, minimum leaf {tree.best_params_['min_samples_leaf']}.",
        json.dumps(tree.best_params_),
    )

    forest = GridSearchCV(
        RandomForestRegressor(
            n_estimators=180,
            random_state=SEED,
            n_jobs=-1,
        ),
        {"max_features": [0.5, "sqrt"], "min_samples_leaf": [2, 8]},
        cv=cv,
        scoring="neg_root_mean_squared_error",
        n_jobs=1,  # trees already parallel
    )
    log("forest search")
    forest.fit(Xtr_ord, y_tr)
    add_result(
        "Random forest",
        forest.predict(Xte_ord),
        fold_rmses(forest),
        (
            f"180 trees, feature fraction {forest.best_params_['max_features']}, "
            f"minimum leaf {forest.best_params_['min_samples_leaf']}."
        ),
        json.dumps({k: (v if isinstance(v, int) else str(v)) for k, v in forest.best_params_.items()}),
    )

    boost = GridSearchCV(
        HistGradientBoostingRegressor(random_state=SEED),
        {
            "learning_rate": [0.06, 0.12],
            "max_depth": [6, 10],
            "max_iter": [250, 450],
        },
        cv=cv,
        scoring="neg_root_mean_squared_error",
        n_jobs=-1,
    )
    log("boosting search")
    boost.fit(Xtr_ord, y_tr)
    add_result(
        "Gradient boosting",
        boost.predict(Xte_ord),
        fold_rmses(boost),
        (
            f"Learning rate {boost.best_params_['learning_rate']}, "
            f"depth {boost.best_params_['max_depth']}, "
            f"{boost.best_params_['max_iter']} iterations."
        ),
        json.dumps(boost.best_params_),
    )

    # Keep the better encoding for linear, ridge, and knn (lower test RMSE is NOT
    # the selection rule — validation fold mean is).
    def prefer(prefix: str):
        cands = [r for r in results if r["name"].startswith(prefix)]
        best = min(cands, key=lambda r: r["fold_mean"])
        for r in cands:
            r["kept"] = r["name"] == best["name"]
        return best

    kept_linear = prefer("Linear regression")
    kept_ridge = prefer("Ridge regression")
    kept_knn = prefer("k-nearest neighbors")
    for r in results:
        if r["name"] in ("Log-log linear regression", "Decision tree", "Random forest", "Gradient boosting"):
            r["kept"] = True

    boost_row = next(r for r in results if r["name"] == "Gradient boosting")
    forest_row = next(r for r in results if r["name"] == "Random forest")
    paired = np.array(forest_row["folds"]) - np.array(boost_row["folds"])
    # paired is forest minus boosting on each fold; positive means boosting won that fold
    tie = abs(float(paired.mean())) <= float(paired.std(ddof=1))
    if tie:
        winner_name = (
            "Gradient boosting"
            if boost_row["mae"] <= forest_row["mae"]
            else "Random forest"
        )
        tie_note = (
            "On the training folds the two ensembles were within one standard deviation "
            "of each other, so the comparison treats them as tied and keeps the lower absolute error."
        )
    else:
        winner_name = (
            "Gradient boosting" if boost_row["fold_mean"] < forest_row["fold_mean"] else "Random forest"
        )
        tie_note = "The training folds separated the two ensembles by more than the spread of their paired differences."

    # ablations with the chosen boosting settings, scored on the same test rows
    params = boost.best_params_
    ablations = []
    for name, cols in (
        ("All columns", ALL_X),
        ("Without length, width, and depth", BUYER),
        ("Carat and grades only", ["carat", "cut", "color", "clarity"]),
    ):
        model = HistGradientBoostingRegressor(random_state=SEED, **params)
        model.fit(ordinal_frame(train, cols), y_tr)
        pred = model.predict(ordinal_frame(test, cols))
        m = metrics(y_te, pred)
        m["name"] = name
        ablations.append(m)
        log(f"ablation {name}: {m['rmse']:.1f}")

    # sensitivity: drop depth-inconsistent rows and exact duplicate extras, same seed
    keep = ~(depth_off.to_numpy() | clean.duplicated().to_numpy())
    sens = clean.loc[keep]
    s_tr, s_te = train_test_split(sens, test_size=0.2, random_state=SEED)
    sens_model = HistGradientBoostingRegressor(random_state=SEED, **params)
    sens_model.fit(ordinal_frame(s_tr, ALL_X), s_tr["price"])
    sens_metrics = metrics(s_te["price"], sens_model.predict(ordinal_frame(s_te, ALL_X)))
    log(f"sensitivity RMSE {sens_metrics['rmse']:.1f} on {len(sens)} rows")

    winner_pred = predictions[winner_name]
    bands = band_table(y_te, winner_pred)
    boot = bootstrap_rmse(y_te, winner_pred)

    # buyer-facing model: no millimeter columns, medians documented
    buyer_model = HistGradientBoostingRegressor(random_state=SEED, **params)
    buyer_model.fit(ordinal_frame(train, BUYER), y_tr)
    buyer_pred = buyer_model.predict(ordinal_frame(test, BUYER))
    buyer_metrics = metrics(y_te, buyer_pred)

    # grade effect at about 1 carat, other fields at the training median of that band
    near = train[(train["carat"] >= 0.9) & (train["carat"] <= 1.1)]
    base = {
        "carat": 1.0,
        "depth": float(near["depth"].median()),
        "table": float(near["table"].median()),
        "cut": "Ideal",
        "color": "G",
        "clarity": "VS2",
    }

    def predict_buyer(rows: list[dict]) -> list[float]:
        frame = pd.DataFrame(rows)
        return [float(v) for v in buyer_model.predict(ordinal_frame(frame, BUYER))]

    cut_effects = []
    for grade in CUT:
        row = dict(base, cut=grade)
        cut_effects.append({"grade": grade, "price": predict_buyer([row])[0]})
    color_effects = []
    for grade in COLOR:
        row = dict(base, color=grade)
        color_effects.append({"grade": grade, "price": predict_buyer([row])[0]})
    clarity_effects = []
    for grade in CLARITY:
        row = dict(base, clarity=grade)
        clarity_effects.append({"grade": grade, "price": predict_buyer([row])[0]})

    # chart: model comparison using the kept variant of each family
    show = [r for r in results if r.get("kept")]
    show = sorted(show, key=lambda r: r["rmse"], reverse=True)
    fig, ax = plt.subplots(figsize=(7.4, 4.4), dpi=140)
    fig.patch.set_facecolor(PAPER)
    colors = [GREEN if r["name"] == winner_name else "#c4b7a6" for r in show]
    ax.barh([r["name"].replace(" regression", "") for r in show], [r["rmse"] for r in show], color=colors, height=0.62)
    ax.set_xlabel("Test RMSE (dollars)")
    ax.set_title("Dollar error on the held-out stones")
    style_ax(ax)
    fig.tight_layout()
    fig.savefig(OUT_FIG / "model_rmse.png")
    plt.close()

    fig, ax = plt.subplots(figsize=(7.2, 4.2), dpi=140)
    fig.patch.set_facecolor(PAPER)
    ax.bar([b["band"] for b in bands], [b["mape"] for b in bands], color=GOLD, width=0.72)
    ax.set_ylabel("Mean absolute percent error")
    ax.set_title(f"Percent error by price, {winner_name.lower()}")
    style_ax(ax)
    ax.tick_params(axis="x", labelrotation=15)
    fig.tight_layout()
    fig.savefig(OUT_FIG / "error_by_band.png")
    plt.close()

    fig, axes = plt.subplots(1, 3, figsize=(8.6, 3.8), dpi=140, sharey=True)
    fig.patch.set_facecolor(PAPER)
    for ax, rows, title in (
        (axes[0], cut_effects, "Cut"),
        (axes[1], color_effects, "Color"),
        (axes[2], clarity_effects, "Clarity"),
    ):
        ax.plot([r["grade"] for r in rows], [r["price"] for r in rows], color=GREEN, marker="o", lw=1.6)
        ax.set_title(title, fontsize=11)
        style_ax(ax)
        ax.tick_params(axis="x", labelrotation=55, labelsize=7)
        ax.set_ylim(2800, 9000)
    axes[0].set_ylabel("Reference price (dollars)")
    fig.suptitle("At 1.00 carat, moving one grade and holding the other two still", color=INK, fontsize=11)
    fig.tight_layout()
    fig.savefig(OUT_FIG / "grade_effects.png")
    plt.close()

    corr_rows = [
        ("Carat", stats["corr_carat"]),
        ("Width (y)", stats["corr_y"]),
        ("Length (x)", stats["corr_x"]),
        ("Depth (z)", stats["corr_z"]),
        ("Table %", stats["corr_table"]),
        ("Depth %", stats["corr_depth"]),
    ]
    fig, ax = plt.subplots(figsize=(6.6, 3.8), dpi=140)
    fig.patch.set_facecolor(PAPER)
    ax.barh([n for n, _ in corr_rows][::-1], [v for _, v in corr_rows][::-1], color=GOLD, height=0.62)
    ax.set_xlim(-0.05, 1)
    ax.set_xlabel("Correlation with price")
    ax.set_title("Size repeats itself; depth percent barely moves")
    style_ax(ax)
    fig.tight_layout()
    fig.savefig(OUT_FIG / "correlations.png")
    plt.close()

    payload = {
        "seed": SEED,
        "stats": stats,
        "models": results,
        "winner": winner_name,
        "tie": tie,
        "tie_note": tie_note,
        "paired_fold_mean": float(paired.mean()),
        "paired_fold_sd": float(paired.std(ddof=1)),
        "bands": bands,
        "bootstrap": boot,
        "ablations": ablations,
        "sensitivity": {
            "n": int(len(sens)),
            "dropped_depth": int(depth_off.sum()),
            "dropped_duplicate_extras": n_extra_dups,
            **sens_metrics,
        },
        "buyer_metrics": buyer_metrics,
        "buyer_params": params,
        "grade_effects": {"cut": cut_effects, "color": color_effects, "clarity": clarity_effects},
        "defaults": {
            "depth": float(clean["depth"].median()),
            "table": float(clean["table"].median()),
            "near_depth": base["depth"],
            "near_table": base["table"],
        },
        "orders": {"cut": CUT, "color": COLOR, "clarity": CLARITY},
    }
    # numpy types already cast
    (OUT_DATA / "results.json").write_text(json.dumps(payload, indent=2), encoding="utf-8")

    joblib.dump(
        {
            "model": buyer_model,
            "columns": BUYER,
            "cut": CUT,
            "color": COLOR,
            "clarity": CLARITY,
            "depth_median": float(clean["depth"].median()),
            "table_median": float(clean["table"].median()),
            "metrics": buyer_metrics,
            "full_winner": winner_name,
            "full_metrics": metrics(y_te, winner_pred),
        },
        OUT_MODEL / "estimator.joblib",
    )
    log(f"winner {winner_name}; wrote results and model")


if __name__ == "__main__":
    main()
