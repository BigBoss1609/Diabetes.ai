from pathlib import Path

import joblib
import pandas as pd
from flask import Flask, jsonify, request, send_from_directory


ROOT = Path(__file__).resolve().parents[1]
MODEL_DIR = ROOT / "models"
FEATURES = [
    "SEX",
    "_AGEG5YR",
    "EDUCA",
    "INCOME2",
    "GENHLTH",
    "BPHIGH4",
    "_BMI5",
    "SMOKE100",
    "EXERANY2",
    "CHOL_STATUS",
]
VALID_CHOICES = {
    "SEX": {1, 2},
    "_AGEG5YR": set(range(1, 14)),
    "EDUCA": set(range(1, 7)),
    "INCOME2": set(range(1, 9)),
    "GENHLTH": set(range(1, 6)),
    "BPHIGH4": {1, 2, 3, 4},
    "SMOKE100": {1, 2},
    "EXERANY2": {1, 2},
}
CHOLESTEROL_CHOICES = {
    "high_cholesterol",
    "never_screened",
    "no_high_cholesterol",
    "refused_cholesterol",
    "refused_screening",
    "unknown_cholesterol",
    "unknown_screening",
}


def load_model(filename):
    path = MODEL_DIR / filename
    if not path.is_file():
        raise FileNotFoundError(f"File model tidak ditemukan: {path}")
    model = joblib.load(path)
    model_features = list(getattr(model, "feature_names_in_", []))
    if model_features and set(model_features) != set(FEATURES):
        raise ValueError(
            f"Fitur pada {filename} tidak cocok dengan form aplikasi: "
            f"{model_features}"
        )
    return model


models = {
    "Random Forest": load_model("rf_tuned_pipeline.joblib"),
    "Logistic Regression": load_model("lr_tuned_pipeline.joblib"),
}

app = Flask(__name__, static_folder=None)


@app.get("/")
@app.get("/index.html")
@app.get("/html/index.html")
def home():
    return send_from_directory(ROOT / "html", "index.html")


@app.get("/loading.html")
@app.get("/html/loading.html")
def loading():
    return send_from_directory(ROOT / "html", "loading.html")


@app.get("/css/<path:filename>")
def styles(filename):
    return send_from_directory(ROOT / "css", filename)


@app.get("/prediksi-manual.html")
@app.get("/html/prediksi-manual.html")
def manual_prediction():
    return send_from_directory(ROOT / "html", "prediksi-manual.html")


@app.get("/riwayat.html")
@app.get("/html/riwayat.html")
def prediction_history():
    return send_from_directory(ROOT / "html", "riwayat.html")


@app.get("/informasi.html")
@app.get("/html/informasi.html")
def diabetes_information():
    return send_from_directory(ROOT / "html", "informasi.html")


@app.get("/tentangmodel.html")
@app.get("/html/tentangmodel.html")
def about_model():
    return send_from_directory(ROOT / "html", "tentangmodel.html")


@app.get("/api/model-info")
def model_info():
    result = []
    for name, model in models.items():
        classifier = model.steps[-1][1]
        params = classifier.get_params(deep=False)
        parameter_names = ("n_estimators", "max_depth", "min_samples_leaf", "criterion") if name == "Random Forest" else ("C", "penalty", "solver", "max_iter")
        preprocessing = []
        for step_name, step in model.steps[:-1]:
            if hasattr(step, "transformers_"):
                for group, transformer, columns in step.transformers_:
                    if isinstance(transformer, str):
                        continue
                    operations = []
                    for operation_name, operation in getattr(transformer, "steps", []):
                        operation_info = {"type": type(operation).__name__}
                        for key in ("strategy", "handle_unknown"):
                            if hasattr(operation, key):
                                operation_info[key] = getattr(operation, key)
                        operations.append(operation_info)
                    preprocessing.append({"features": list(columns), "operations": operations})
        result.append({
            "name": name,
            "filename": "rf_tuned_pipeline.joblib" if name == "Random Forest" else "lr_tuned_pipeline.joblib",
            "estimator": type(classifier).__name__,
            "features": list(model.feature_names_in_),
            "classes": model.classes_.tolist(),
            "parameters": {key: params[key] for key in parameter_names if key in params},
            "preprocessing": preprocessing,
        })
    return jsonify({"models": result})


@app.get("/js/<path:filename>")
def scripts(filename):
    return send_from_directory(ROOT / "js", filename)


def validate_payload(payload):
    if not isinstance(payload, dict):
        return "Body harus berupa objek JSON."

    missing = [feature for feature in FEATURES if feature not in payload]
    if missing:
        return f"Kolom berikut belum diisi: {', '.join(missing)}."

    for feature, allowed in VALID_CHOICES.items():
        value = payload[feature]
        if isinstance(value, bool) or not isinstance(value, int) or value not in allowed:
            return f"Nilai {feature} tidak valid."

    bmi = payload["_BMI5"]
    if isinstance(bmi, bool) or not isinstance(bmi, (int, float)):
        return "Nilai _BMI5 harus berupa angka."
    if not 10 <= bmi <= 100:
        return "Nilai _BMI5 harus berupa BMI biasa antara 10 dan 100, bukan BMI × 100."

    if (
        not isinstance(payload["CHOL_STATUS"], str)
        or payload["CHOL_STATUS"] not in CHOLESTEROL_CHOICES
    ):
        return "Nilai CHOL_STATUS tidak dikenal."

    return None


@app.post("/api/predict")
def predict():
    payload = request.get_json(silent=True)
    error = validate_payload(payload)
    if error:
        return jsonify({"error": error}), 400

    row = {feature: payload[feature] for feature in FEATURES}
    data = pd.DataFrame([row], columns=FEATURES)
    results = {}

    for name, model in models.items():
        prediction = model.predict(data)[0]
        if hasattr(prediction, "item"):
            prediction = prediction.item()
        result = {"prediction": prediction}
        if hasattr(model, "predict_proba"):
            probabilities = model.predict_proba(data)[0]
            classes = list(model.classes_)
            positive_index = next(
                (
                    index
                    for index, value in enumerate(classes)
                    if value == 1 or value == "1"
                ),
                None,
            )
            if positive_index is not None:
                result["probability_positive"] = float(
                    probabilities[positive_index]
                )
        results[name] = result

    return jsonify({"models": results})


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
