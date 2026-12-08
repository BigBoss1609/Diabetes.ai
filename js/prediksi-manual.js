const form = document.querySelector('#manual-form');
const button = document.querySelector('#predict-button');
const errorBox = document.querySelector('#form-error');
const panel = document.querySelector('.result-panel');
const conclusion = document.querySelector('#conclusion');
const conclusionText = document.querySelector('#conclusion-text');
const cards = [...document.querySelectorAll('[data-model]')];
const percentage = new Intl.NumberFormat('id-ID', { style: 'percent', maximumFractionDigits: 1 });

function resetResults(message) {
  for (const card of cards) {
    card.querySelector('.probability').textContent = '—';
    const status = card.querySelector('.status');
    status.className = 'status neutral';
    status.textContent = 'Belum diprediksi';
  }
  conclusion.className = 'conclusion neutral';
  conclusionText.textContent = message;
}

form.addEventListener('input', () => {
  errorBox.hidden = true;
  resetResults('Data telah berubah. Klik Prediksi Sekarang untuk memperbarui hasil.');
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const payload = Object.fromEntries(new FormData(form));
  for (const key of Object.keys(payload)) {
    if (key !== 'CHOL_STATUS') payload[key] = Number(payload[key]);
  }
  button.disabled = true;
  button.textContent = 'Memproses prediksi…';
  panel.setAttribute('aria-busy', 'true');
  errorBox.hidden = true;
  resetResults('Sedang memproses data Anda…');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  // Prevent edits during a request so results always match the displayed input.
  const fields = [...form.querySelectorAll('input, select')];
  fields.forEach(field => { field.disabled = true; });
  try {
    const response = await fetch('/api/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Prediksi gagal. Periksa backend lalu coba kembali.');
    }
    const data = await response.json();
    const results = cards.map(card => data.models?.[card.dataset.model]);
    if (results.some(result => !result || ![0, 1].includes(Number(result.prediction)) ||
      !Number.isFinite(result.probability_positive) || result.probability_positive < 0 || result.probability_positive > 1)) {
      throw new Error('Hasil dari server tidak lengkap atau tidak valid.');
    }
    cards.forEach((card, index) => {
      const result = results[index];
      const positive = Number(result.prediction) === 1;
      card.querySelector('.probability').textContent = percentage.format(result.probability_positive);
      const status = card.querySelector('.status');
      status.className = `status${positive ? ' positive' : ''}`;
      status.textContent = positive ? '● Diabetes' : '✓ Tidak Diabetes';
    });
    const predictions = results.map(result => Number(result.prediction));
    if (predictions.every(value => value === 0)) {
      conclusion.className = 'conclusion';
      conclusionText.textContent = 'Kedua model memprediksi Tidak Diabetes.';
    } else if (predictions.every(value => value === 1)) {
      conclusion.className = 'conclusion positive';
      conclusionText.textContent = 'Kedua model memprediksi Diabetes.';
    } else {
      conclusion.className = 'conclusion mixed';
      conclusionText.textContent = 'Hasil kedua model berbeda. Satu model memprediksi Diabetes dan satu model memprediksi Tidak Diabetes.';
    }
    try {
      const key = 'diabetesai-prediction-history';
      const stored = JSON.parse(localStorage.getItem(key) || '[]');
      if (!Array.isArray(stored)) throw new Error('Format riwayat tidak valid');
      stored.unshift({ id: crypto.randomUUID(), date: new Date().toISOString(), models: data.models,
        label: conclusionText.textContent });
      localStorage.setItem(key, JSON.stringify(stored));
    } catch (error) {
      errorBox.textContent = 'Prediksi berhasil, tetapi riwayat tidak dapat disimpan di browser ini.';
      errorBox.hidden = false;
    }
    if (window.matchMedia('(max-width: 760px)').matches) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (error) {
    resetResults('Prediksi belum berhasil. Periksa data dan coba kembali.');
    errorBox.textContent = error.name === 'AbortError'
      ? 'Server terlalu lama merespons. Silakan coba kembali.'
      : `Prediksi gagal: ${error.message}`;
    errorBox.hidden = false;
  } finally {
    clearTimeout(timeout);
    fields.forEach(field => { field.disabled = false; });
    button.disabled = false;
    button.textContent = '▶  Prediksi Sekarang';
    panel.setAttribute('aria-busy', 'false');
  }
});
