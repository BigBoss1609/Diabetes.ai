from pathlib import Path
from flask import Flask, render_template, request, jsonify
import joblib
import pandas as pd

ROOT = Path(__file__).resolve().parent
app = Flask(__name__)
MODELS = {
    'random_forest': joblib.load(ROOT / 'models/rf_tuned_pipeline.joblib'),
    'logistic_regression': joblib.load(ROOT / 'models/lr_tuned_pipeline.joblib'),
}
FEATURES = ['SEX', '_AGEG5YR', 'EDUCA', 'INCOME2', 'GENHLTH', 'BPHIGH4', '_BMI5', 'SMOKE100', 'EXERANY2', 'CHOL_STATUS']
NUMERIC_CATEGORIES = {
    'SEX': {1, 2}, '_AGEG5YR': set(range(1,15)),
    'EDUCA': set(range(1,7)), 'INCOME2': set(range(1,9)),
    'GENHLTH': set(range(1,6)), 'BPHIGH4': set(range(1,5)),
    'SMOKE100': {1, 2}, 'EXERANY2': {1, 2},
}
CHOLESTEROL = {'high_cholesterol', 'never_screened', 'no_high_cholesterol',
               'refused_cholesterol', 'refused_screening', 'unknown_cholesterol', 'unknown_screening'}

@app.get('/')
def home():
    return render_template('index.html', options=NUMERIC_CATEGORIES, cholesterol=sorted(CHOLESTEROL))

@app.post('/api/predict')
def predict():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(error='Kirim JSON object.'), 400
    errors, cleaned = {}, {}
    for feature, allowed in NUMERIC_CATEGORIES.items():
        try:
            raw = data[feature]
            if isinstance(raw, bool) or str(raw).strip() not in {str(v) for v in allowed}:
                raise ValueError()
            cleaned[feature] = float(raw)
        except (KeyError, ValueError, TypeError):
            errors[feature] = 'Pilih kode kategori yang tersedia.'
    try:
        bmi = float(data['_BMI5'])
        if not 10 <= bmi <= 100 or not pd.notna(bmi):
            raise ValueError()
        cleaned['_BMI5'] = bmi
    except (KeyError, ValueError, TypeError):
        errors['_BMI5'] = 'BMI harus berupa angka 10–100.'
    if data.get('CHOL_STATUS') not in CHOLESTEROL:
        errors['CHOL_STATUS'] = 'Pilih status kolesterol yang tersedia.'
    else:
        cleaned['CHOL_STATUS'] = data['CHOL_STATUS']
    if errors:
        return jsonify(error='Data tidak valid', fields=errors), 400
    frame = pd.DataFrame([cleaned], columns=FEATURES)
    results = {}
    try:
        for name, model in MODELS.items():
            predicted = int(model.predict(frame)[0])
            result = {'class_code': predicted}
            if hasattr(model, 'predict_proba'):
                probabilities = model.predict_proba(frame)[0]
                result['probability_class_1'] = float(probabilities[list(model.classes_).index(1)])
            results[name] = result
    except Exception:
        app.logger.exception('Model prediction failed')
        return jsonify(error='Prediksi gagal. Periksa versi library dan format model.'), 500
    return jsonify(results=results, note='Kode kelas 0/1 perlu diverifikasi terhadap definisi target dataset pelatihan. Ini bukan diagnosis medis.')

if __name__ == '__main__':
    app.run(debug=True)
