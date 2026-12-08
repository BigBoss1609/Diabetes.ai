const labels = {SEX: 'Jenis kelamin', _AGEG5YR: 'Kelompok usia', EDUCA: 'Pendidikan', INCOME2: 'Pendapatan', GENHLTH: 'Kesehatan umum', BPHIGH4: 'Status tekanan darah', _BMI5: 'Indeks massa tubuh (BMI)', SMOKE100: 'Riwayat merokok', EXERANY2: 'Aktivitas fisik', CHOL_STATUS: 'Status kolesterol'};
const parameterLabels = {n_estimators: 'Jumlah pohon', max_depth: 'Kedalaman maksimum', min_samples_leaf: 'Minimum sampel per daun', criterion: 'Kriteria pemisahan', C: 'Parameter C', penalty: 'Regularisasi', solver: 'Solver', max_iter: 'Iterasi maksimum'};
const descriptions = {'Random Forest': 'Menggabungkan banyak pohon keputusan untuk menghasilkan klasifikasi dan probabilitas kelas.', 'Logistic Regression': 'Menggunakan hubungan antara fitur masukan untuk menghitung probabilitas kelas dengan fungsi logistik.'};
const statusBox = document.querySelector('#load-status');
const retry = document.querySelector('#retry');
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function operationDescription(operation) {
  if (operation.type === 'SimpleImputer') return operation.strategy === 'median' ? 'Nilai kosong diisi dengan median.' : `Nilai kosong diisi dengan ${operation.strategy === 'most_frequent' ? 'kategori paling sering muncul' : operation.strategy}.`;
  if (operation.type === 'StandardScaler') return 'StandardScaler menstandarkan fitur numerik.';
  if (operation.type === 'OneHotEncoder') return `One-hot encoding untuk kategori${operation.handle_unknown === 'ignore' ? '; kategori baru diabaikan oleh encoder' : ''}.`;
  return operation.type;
}
function render(data) {
  if (!Array.isArray(data.models) || !data.models.length || data.models.some(model => !Array.isArray(model.features) || !Array.isArray(model.classes) || !Array.isArray(model.preprocessing) || !model.parameters)) throw new Error('Informasi model dari server tidak lengkap.');
  const cards = document.querySelector('#model-cards');
  const preprocessing = document.querySelector('#preprocessing-content');
  const features = document.querySelector('#feature-list');
  cards.replaceChildren(); preprocessing.replaceChildren(); features.replaceChildren();
  document.querySelector('#model-count').textContent = data.models.length;
  document.querySelector('#feature-count').textContent = new Set(data.models.flatMap(model => model.features)).size;
  document.querySelector('#class-count').textContent = new Set(data.models.flatMap(model => model.classes)).size;
  for (const model of data.models) {
    const card = element('article', undefined, 'model-card');
    card.append(element('span', 'Pipeline klasifikasi', 'model-type'), element('h2', model.name), element('p', descriptions[model.name] || model.estimator), element('code', model.filename));
    const parameters = element('dl', undefined, 'parameter-list');
    for (const [key, value] of Object.entries(model.parameters)) {
      const row = element('div');
      row.append(element('dt', parameterLabels[key] || key), element('dd', value === null ? 'Tanpa batas' : String(value)));
      parameters.append(row);
    }
    const classes = element('div');
    classes.append(element('dt', 'Kelas keluaran'), element('dd', model.classes.join(' / ')));
    parameters.append(classes); card.append(parameters); cards.append(card);
    const group = element('div', undefined, 'preprocess-group');
    group.append(element('strong', model.name));
    for (const branch of model.preprocessing) {
      group.append(element('p', branch.features.map(feature => labels[feature] || feature).join(', ')));
      const list = element('ul');
      branch.operations.forEach(operation => list.append(element('li', operationDescription(operation))));
      group.append(list);
    }
    preprocessing.append(group);
  }
  for (const feature of new Set(data.models.flatMap(model => model.features))) {
    const item = element('div', undefined, 'feature-item');
    item.append(element('strong', labels[feature] || feature), element('code', feature));
    features.append(item);
  }
}
async function loadModels() {
  const cards = document.querySelector('#model-cards');
  statusBox.hidden = false; statusBox.textContent = 'Memuat informasi model...';
  retry.hidden = true; cards.setAttribute('aria-busy', 'true');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch('/api/model-info', {signal: controller.signal});
    if (!response.ok) throw new Error('Server belum dapat membaca informasi model.');
    render(await response.json());
    statusBox.hidden = true;
  } catch (error) {
    statusBox.textContent = 'Informasi model belum dapat dimuat. Pastikan backend aplikasi berjalan, lalu coba lagi.';
    retry.hidden = false;
  } finally {
    clearTimeout(timeout);
    cards.setAttribute('aria-busy', 'false');
  }
}
retry.addEventListener('click', loadModels);
loadModels();
