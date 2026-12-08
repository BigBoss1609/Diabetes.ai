const historyKey = 'diabetesai-prediction-history';
const names = ['Logistic Regression', 'Random Forest'];
const pageSize = 6;
const rows = document.querySelector('#history-rows');
const detail = document.querySelector('#detail-content');
const deleteButton = document.querySelector('#delete-record');
const search = document.querySelector('#search');
const filter = document.querySelector('#filter');
const storageMessage = document.querySelector('#storage-message');
const pct = new Intl.NumberFormat('id-ID', { style: 'percent', maximumFractionDigits: 1 });
let entries = [], page = 1, selected = null, storageValid = true;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function dateOf(item) { return new Date(item.date); }
function validDate(item) { return Number.isFinite(dateOf(item).getTime()); }
function formatDate(item, options) {
  return validDate(item) ? dateOf(item).toLocaleString('id-ID', options) : 'Tanggal tidak tersedia';
}
function outcome(item) {
  const models = names.map(name => item.models?.[name]);
  if (models.some(model => !model || ![0, 1].includes(Number(model.prediction)))) return 'unknown';
  const predictions = models.map(model => Number(model.prediction));
  return predictions.every(value => value === 0) ? 'negative' : predictions.every(value => value === 1) ? 'positive' : 'mixed';
}
const labels = { negative: 'Tidak Diabetes', positive: 'Diabetes', mixed: 'Model Berbeda', unknown: 'Data Lama' };
function badge(kind) { return element('span', labels[kind], `badge ${kind}`); }
function probability(model) {
  const value = model?.probability_positive;
  return Number.isFinite(value) && value >= 0 && value <= 1 ? pct.format(value) : '—';
}
function readHistory() {
  try {
    const stored = JSON.parse(localStorage.getItem(historyKey) || '[]');
    if (!Array.isArray(stored) || stored.some(item => !item || typeof item !== 'object' || Array.isArray(item))) throw new Error();
    entries = stored.map((item, index) => ({ ...item, _key: String(index) }))
      .sort((a, b) => (validDate(b) ? dateOf(b).getTime() : 0) - (validDate(a) ? dateOf(a).getTime() : 0));
    storageValid = true;
    storageMessage.hidden = true;
  } catch {
    entries = []; storageValid = false;
    storageMessage.textContent = 'Riwayat tidak dapat dibaca. Periksa izin penyimpanan browser. Data yang tersimpan tidak diubah.';
    storageMessage.hidden = false;
  }
}
function filteredEntries() {
  const query = search.value.trim().toLocaleLowerCase('id-ID');
  return entries.filter(item => {
    const dates = [formatDate(item, { day: 'numeric', month: 'long', year: 'numeric' }),
      formatDate(item, { day: '2-digit', month: 'short', year: 'numeric' }),
      formatDate(item, { day: '2-digit', month: '2-digit', year: 'numeric' }), String(item.date || '')];
    return (filter.value === 'all' || outcome(item) === filter.value) && dates.some(date => date.toLocaleLowerCase('id-ID').includes(query));
  });
}
function renderDetail(item) {
  detail.replaceChildren();
  deleteButton.hidden = !item;
  if (!item) { detail.append(element('p', 'Pilih riwayat untuk melihat detail prediksi.', 'empty-detail')); return; }
  const dateBlock = element('div', undefined, 'detail-date');
  for (const [title, value] of [['Tanggal', formatDate(item, { day: 'numeric', month: 'long', year: 'numeric' })],
    ['Waktu', formatDate(item, { hour: '2-digit', minute: '2-digit', timeZoneName: 'short' })]]) {
    const line = element('div'); line.append(element('small', title), element('span', value)); dateBlock.append(line);
  }
  detail.append(dateBlock, element('h3', '▥  Hasil Model', 'detail-model-title'));
  for (const name of names) {
    const model = item.models?.[name];
    const card = element('article', undefined, 'model-result');
    const content = element('div', undefined, 'model-content');
    const values = element('div', undefined, 'result-values');
    const amount = element('div');
    amount.append(element('small', 'Probabilitas Diabetes'), element('strong', probability(model), 'probability'));
    const kind = model && [0, 1].includes(Number(model.prediction)) ? (Number(model.prediction) === 1 ? 'positive' : 'negative') : 'unknown';
    values.append(amount, badge(kind)); content.append(element('h3', name), values);
    const icon = element('span', name === names[0] ? undefined : '\u2667', 'result-icon');
    if (name === names[0]) icon.innerHTML = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" style="vertical-align:middle"><rect x="5" y="4" width="14" height="11" rx="1.5"/><path d="m5 15-3 4a1 1 0 0 0 .8 1h18.4a1 1 0 0 0 .8-1l-3-4M10 17h4"/></svg>';
    card.append(icon, content); detail.append(card);
  }
  const kind = outcome(item), summary = element('div', undefined, `conclusion ${kind}`);
  const text = element('div');
  const summaries = { negative: 'Kedua model memprediksi Tidak Diabetes.', positive: 'Kedua model memprediksi Diabetes.',
    mixed: 'Hasil kedua model berbeda. Lihat hasil masing-masing model di atas.', unknown: 'Riwayat lama belum memiliki detail model. Lakukan prediksi baru untuk menyimpan detail lengkap.' };
  text.append(element('h3', 'Kesimpulan'), element('p', summaries[kind])); summary.append(element('span', '☑'), text); detail.append(summary);
  if (kind === 'unknown' && typeof item.label === 'string') detail.append(element('p', item.label, 'history-note'));
}
function render() {
  document.querySelector('#total-count').textContent = entries.length;
  document.querySelector('#negative-count').textContent = entries.filter(item => outcome(item) === 'negative').length;
  document.querySelector('#positive-count').textContent = entries.filter(item => outcome(item) === 'positive').length;
  document.querySelector('#last-date').textContent = entries.length ? formatDate(entries[0], { day: 'numeric', month: 'short', year: 'numeric' }) : 'Belum ada';
  const filtered = filteredEntries(), pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  page = Math.max(1, Math.min(page, pages));
  if (!filtered.some(item => item._key === selected)) selected = filtered[0]?._key ?? null;
  rows.replaceChildren();
  const start = (page - 1) * pageSize;
  filtered.slice(start, start + pageSize).forEach((item, index) => {
    const row = element('tr');
    if (selected === item._key) row.className = 'selected';
    row.append(element('td', String(start + index + 1)), element('td', formatDate(item, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })));
    const methods = element('td'); methods.append(element('span', 'LR', 'model-tag'), element('span', 'RF', 'model-tag rf'));
    const result = element('td'); result.append(badge(outcome(item)));
    const probs = element('td', undefined, 'probabilities');
    probs.append(element('div', `LR: ${probability(item.models?.[names[0]])}`), element('div', `RF: ${probability(item.models?.[names[1]])}`));
    const action = element('td'), view = element('button', '◉', 'view-button');
    view.type = 'button'; view.setAttribute('aria-label', `Lihat detail prediksi ${start + index + 1}`);
    view.setAttribute('aria-pressed', String(selected === item._key));
    view.addEventListener('click', () => { selected = item._key; render(); });
    action.append(view); row.append(methods, result, probs, action); rows.append(row);
  });
  if (!filtered.length) {
    const row = element('tr'), cell = element('td', entries.length ? 'Tidak ada riwayat yang sesuai pencarian.' : 'Belum ada riwayat. Lakukan prediksi untuk melihat hasil di sini.', 'empty-row');
    cell.colSpan = 6; row.append(cell); rows.append(row);
  }
  document.querySelector('#page-info').textContent = filtered.length ? `Menampilkan ${start + 1}–${Math.min(start + pageSize, filtered.length)} dari ${filtered.length} riwayat` : 'Menampilkan 0 riwayat';
  const pagination = document.querySelector('#pagination'); pagination.replaceChildren();
  function pageButton(text, target, disabled, current = false) {
    const button = element('button', text); button.type = 'button'; button.disabled = disabled;
    button.setAttribute('aria-label', `Halaman ${target}`);
    if (current) button.setAttribute('aria-current', 'page');
    button.addEventListener('click', () => { page = target; selected = filtered[(page - 1) * pageSize]?._key ?? null; render(); });
    pagination.append(button);
  }
  pageButton('‹', page - 1, page === 1);
  const visible = new Set([1, pages, page - 1, page, page + 1].filter(value => value >= 1 && value <= pages));
  let previous = 0;
  for (const number of [...visible].sort((a,b) => a-b)) {
    if (previous && number - previous > 1) pagination.append(element('span', '…'));
    pageButton(String(number), number, false, page === number); previous = number;
  }
  pageButton('›', page + 1, page === pages);
  renderDetail(entries.find(item => item._key === selected));
}
search.addEventListener('input', () => { page = 1; selected = null; render(); });
filter.addEventListener('change', () => { page = 1; selected = null; render(); });
deleteButton.addEventListener('click', () => {
  if (!storageValid || selected === null) return;
  // Reload before deletion to avoid overwriting changes made by another tab.
  const item = entries.find(entry => entry._key === selected);
  try {
    const stored = JSON.parse(localStorage.getItem(historyKey) || '[]');
    if (!Array.isArray(stored)) throw new Error();
    const index = stored.findIndex(entry => item.id ? entry.id === item.id : JSON.stringify(entry) === JSON.stringify(Object.fromEntries(Object.entries(item).filter(([key]) => key !== '_key'))));
    if (index !== -1) { stored.splice(index, 1); localStorage.setItem(historyKey, JSON.stringify(stored)); }
    selected = null; readHistory(); render();
  } catch {
    storageMessage.textContent = 'Riwayat tidak dapat dihapus. Periksa izin penyimpanan browser.'; storageMessage.hidden = false;
  }
});
window.addEventListener('storage', event => { if (event.key === historyKey || event.key === null) { selected = null; readHistory(); render(); } });
readHistory(); render();
