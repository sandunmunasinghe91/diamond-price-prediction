"""Reference price site for the diamond study. The model file is loaded once."""

from __future__ import annotations

import json
import os
from pathlib import Path

import joblib
import pandas as pd
from flask import Flask, jsonify, render_template, request

ROOT = Path(__file__).resolve().parent
bundle = joblib.load(ROOT / "model" / "estimator.joblib")
results = json.loads((ROOT / "data" / "results.json").read_text(encoding="utf-8"))

MODEL = bundle["model"]
COLUMNS = bundle["columns"]
CUT = bundle["cut"]
COLOR = bundle["color"]
CLARITY = bundle["clarity"]
DEPTH_MEDIAN = float(bundle["depth_median"])
TABLE_MEDIAN = float(bundle["table_median"])

app = Flask(__name__)
app.config["TEMPLATES_AUTO_RELOAD"] = True


def money(value: float) -> str:
    return f"${value:,.0f}"


def plain(value: float, digits: int = 0) -> str:
    return f"{value:,.{digits}f}"


app.jinja_env.filters["money"] = money
app.jinja_env.filters["plain"] = plain


def kept_models() -> list[dict]:
    rows = [row for row in results["models"] if row.get("kept")]
    rows.sort(key=lambda row: row["rmse"])
    return rows


def encoding_line(prefix: str) -> str:
    group = [row for row in results["models"] if row["name"].startswith(prefix)]
    if len(group) < 2:
        return ""
    kept = min(group, key=lambda row: row["fold_mean"])
    other = max(group, key=lambda row: row["fold_mean"])
    family = prefix.rstrip()
    return (
        f"For {family.lower()}, {kept['name'].split('(')[-1].rstrip(')')} "
        f"had the lower cross-validated error "
        f"(${kept['fold_mean']:,.0f} against ${other['fold_mean']:,.0f}), so that is the version in the table."
    )


def comparison_line(models: list[dict], tie_note: str) -> str:
    by_name = {row["name"]: row for row in models}
    forest = by_name["Random forest"]
    boost = by_name["Gradient boosting"]
    return (
        f"On the test stones the forest’s RMSE is {money(forest['rmse'])} and boosting’s is {money(boost['rmse'])}. "
        f"The average absolute miss is {money(forest['mae'])} for the forest and {money(boost['mae'])} for boosting. "
        f"{tie_note}"
    )


def grade_blurb(effects: dict) -> str:
    cut, color, clarity = effects["cut"], effects["color"], effects["clarity"]
    cut_prices = [row["price"] for row in cut]
    dip = ""
    if any(later + 1 < earlier for earlier, later in zip(cut_prices, cut_prices[1:])):
        dip = " Cut does not rise at every step. In this slice Premium sits a little under Very Good."
    return (
        f"Clarity runs from {money(clarity[0]['price'])} at {clarity[0]['grade']} "
        f"to {money(clarity[-1]['price'])} at {clarity[-1]['grade']}. "
        f"Color runs from {money(color[0]['price'])} at {color[0]['grade']} "
        f"to {money(color[-1]['price'])} at {color[-1]['grade']}. "
        f"Cut runs from {money(cut[0]['price'])} at {cut[0]['grade']} "
        f"to {money(cut[-1]['price'])} at {cut[-1]['grade']}, the smallest of the three moves."
        f"{dip}"
    )


def ordered(mapping: dict, keys: list[str]) -> list[dict]:
    return [{"grade": key, "value": mapping[key]} for key in keys if key in mapping]


@app.route("/")
def home():
    stats = results["stats"]
    winner = next(row for row in results["models"] if row["name"] == results["winner"])
    return render_template(
        "index.html",
        stats=stats,
        models=kept_models(),
        winner=winner,
        winner_name=results["winner"],
        tie_note=results["tie_note"],
        bands=results["bands"],
        bootstrap=results["bootstrap"],
        ablations=results["ablations"],
        sensitivity=results["sensitivity"],
        buyer=results["buyer_metrics"],
        effects=results["grade_effects"],
        defaults=results["defaults"],
        cut_medians=ordered(stats["median_by_cut"], CUT),
        color_medians=ordered(stats["median_by_color"], list(reversed(COLOR))),
        clarity_medians=ordered(stats["median_by_clarity"], CLARITY),
        encoding_notes=[
            encoding_line("Linear regression"),
            encoding_line("Ridge regression"),
            encoding_line("k-nearest neighbors"),
        ],
        cuts=CUT,
        colors=list(reversed(COLOR)),
        clarities=list(reversed(CLARITY)),
        depth_median=DEPTH_MEDIAN,
        table_median=TABLE_MEDIAN,
        seed=results["seed"],
        comparison=comparison_line(results["models"], results["tie_note"]),
        grade_blurb=grade_blurb(results["grade_effects"]),
    )


def _number(payload: dict, key: str):
    raw = payload.get(key)
    if raw is None or raw == "":
        return None
    return float(raw)


@app.route("/api/predict", methods=["POST"])
def predict():
    payload = request.get_json(silent=True) or {}
    try:
        carat = float(payload["carat"])
        cut = payload["cut"]
        color = payload["color"]
        clarity = payload["clarity"]
        if cut not in CUT or color not in COLOR or clarity not in CLARITY:
            raise ValueError("unknown grade")
        if not (0.2 <= carat <= 5.01):
            raise ValueError("carat")
        depth = _number(payload, "depth")
        table = _number(payload, "table")
        used_defaults = []
        if depth is None:
            depth = DEPTH_MEDIAN
            used_defaults.append("depth")
        if table is None:
            table = TABLE_MEDIAN
            used_defaults.append("table")
        if not (40 <= depth <= 80) or not (40 <= table <= 95):
            raise ValueError("proportion")
    except (KeyError, TypeError, ValueError):
        return jsonify({"error": "Check the carat and the three grades. Depth and table, if you type them, should look like percents from a lab report."}), 400

    frame = pd.DataFrame(
        [
            {
                "carat": carat,
                "cut": CUT.index(cut),
                "color": COLOR.index(color),
                "clarity": CLARITY.index(clarity),
                "depth": depth,
                "table": table,
            }
        ]
    )
    price = float(MODEL.predict(frame[COLUMNS])[0])
    price = max(price, 0.0)
    return jsonify(
        {
            "price": round(price),
            "mae": round(results["buyer_metrics"]["mae"]),
            "used_defaults": used_defaults,
            "depth": round(depth, 1),
            "table": round(table, 1),
        }
    )


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=False)
