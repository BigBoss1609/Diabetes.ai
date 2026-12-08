const messages = document.querySelector("#messages");
const chatForm = document.querySelector("#chat-form");
const chatInput = document.querySelector("#chat-input");
const predictionForm = document.querySelector("#prediction-form");
const submitButton = predictionForm.querySelector(".submit-button");
const historyKey = "diabetesai-prediction-history";

function addMessage(text, sender = "bot", options = {}) {
  const row = document.createElement("article");
  row.className = `message-row ${sender}-row`;

  if (sender === "bot") {
    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.setAttribute("aria-hidden", "true");
    row.append(avatar);
  }

  const content = document.createElement("div");
  const bubble = document.createElement("div");
  bubble.className = `bubble ${sender}-bubble`;
  bubble.textContent = text;
  if (options.lines) {
    bubble.textContent = "";
    for (const segments of options.lines) {
      const paragraph = document.createElement("p");
      paragraph.style.margin = "0 0 14px";
      for (const segment of segments) {
        const part = document.createElement(segment.bold ? "strong" : "span");
        part.textContent = segment.text;
        paragraph.append(part);
      }
      bubble.append(paragraph);
    }
    bubble.lastElementChild.style.marginBottom = "0";
  }
  content.append(bubble);

  const time = document.createElement("time");
  time.className = "message-time";
  time.textContent = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
  content.append(time);
  row.append(content);

  if (options.before) {
    messages.insertBefore(row, options.before);
  } else {
    messages.append(row);
  }
  messages.scrollTop = messages.scrollHeight;
  return row;
}

function moveToPrediction() {
  predictionForm.scrollIntoView({ behavior: "smooth", block: "center" });
  predictionForm.querySelector("select, input").focus({ preventScroll: true });
}

function getHistory() {
  try {
    const stored = JSON.parse(localStorage.getItem(historyKey) || "[]");
    return Array.isArray(stored) ? stored : [];
  } catch (error) {
    console.error("Riwayat prediksi tidak dapat dibaca.", error);
    return [];
  }
}

function saveHistory(item) {
  const history = getHistory();
  history.unshift(item);
  localStorage.setItem(historyKey, JSON.stringify(history));
}

function replyTo(message) {
  const normalized = message.toLocaleLowerCase("id-ID");

  if (normalized.includes("variabel")) {
    return "Model memakai SEX (jenis kelamin), _AGEG5YR (kelompok usia), EDUCA (pendidikan), INCOME2 (pendapatan), GENHLTH (kesehatan umum), BPHIGH4 (tekanan darah), _BMI5 (nilai BMI biasa, bukan dikali 100), SMOKE100 (riwayat merokok), EXERANY2 (aktivitas fisik), dan CHOL_STATUS (status kolesterol).";
  }

  if (
    normalized.includes("diabetes") ||
    normalized.includes("gejala") ||
    normalized.includes("gula darah")
  ) {
    return "Diabetes adalah kondisi ketika kadar gula darah terlalu tinggi. Gejala dapat meliputi sering haus atau buang air kecil, mudah lelah, dan penglihatan kabur, tetapi sebagian orang tidak merasakan gejala. Pemeriksaan dan penilaian tenaga kesehatan diperlukan untuk diagnosis.";
  }

  if (
    normalized.includes("model") ||
    normalized.includes("random forest") ||
    normalized.includes("logistic")
  ) {
    return "Aplikasi ini menjalankan dua pipeline yang Anda berikan: Random Forest dan Logistic Regression. Hasilnya merupakan demonstrasi klasifikasi dari data survei, bukan diagnosis medis atau penilaian klinis.";
  }

  if (normalized.includes("prediksi") || normalized.includes("risiko")) {
    moveToPrediction();
    return "Silakan isi form dengan nilai dan kode kategori sesuai sumber data pelatihan, lalu pilih Prediksi Sekarang. Masukkan BMI sebagai angka biasa (contoh: 22,04), bukan dikali 100.";
  }

  return "Saya bisa membantu menjelaskan diabetes, variabel yang digunakan model, atau cara mencoba demo prediksi. Untuk pertanyaan kesehatan pribadi, silakan berkonsultasi dengan tenaga kesehatan.";
}

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;

  addMessage(text, "user");
  chatInput.value = "";
  window.setTimeout(() => addMessage(replyTo(text)), 250);
});

document.querySelectorAll("[data-prompt]").forEach((button) => {
  button.addEventListener("click", () => {
    const prompt = button.dataset.prompt;
    if (prompt === "prediction") {
      addMessage("Saya ingin mencoba demo prediksi.", "user");
      window.setTimeout(() => addMessage(replyTo("prediksi")), 200);
      return;
    }
    if (prompt === "variables") {
      addMessage("Variabel apa saja yang digunakan?", "user");
      window.setTimeout(() => addMessage(replyTo("variabel")), 200);
      return;
    }
    addMessage(prompt, "user");
    window.setTimeout(() => addMessage(replyTo(prompt)), 200);
  });
});

document.querySelectorAll("[data-action]").forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.action;
    document.querySelectorAll(".nav-link").forEach((item) => {
      item.classList.toggle("active", item.dataset.action === action);
    });

    if (action === "prediction") {
      window.location.href = "prediksi-manual.html";
    } else if (action === "history") {
      window.location.href = "riwayat.html";
    } else if (action === "information") {
      window.location.href = "informasi.html";
    } else if (action === "model") {
      window.location.href = "tentangmodel.html";
    } else if (action === "chat") {
      messages.scrollTo({ top: 0, behavior: "smooth" });
    }
  });
});

// Open the selected section when returning from the manual prediction page.
function openNavigationSection() {
  const action = window.location.hash.slice(1);
  if (["history", "information", "model"].includes(action)) {
    document.querySelector(`.nav-link[data-action="${action}"]`)?.click();
  }
}
window.addEventListener("hashchange", openNavigationSection);
openNavigationSection();

predictionForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  submitButton.disabled = true;
  submitButton.textContent = "Memproses prediksi...";

  const values = Object.fromEntries(new FormData(predictionForm).entries());
  values._BMI5 = Number(values._BMI5);
  for (const key of ["SEX", "_AGEG5YR", "EDUCA", "INCOME2", "GENHLTH", "BPHIGH4", "SMOKE100", "EXERANY2"]) {
    values[key] = Number(values[key]);
  }

  try {
    const response = await fetch("/api/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || "Prediksi gagal. Periksa server dan data Anda.");
    }

    const modelResults = Object.entries(result.models || {});
    if (!modelResults.length) {
      throw new Error("Server tidak mengembalikan hasil dari model.");
    }

    modelResults.sort(([a], [b]) => a.localeCompare(b));
    const lines = [[{ text: "🩺 Hasil Prediksi Diabetes", bold: true }]];
    const labels = modelResults.map(([name, modelResult]) => {
        const prediction = Number(modelResult.prediction);
        const predictedLabel =
          prediction === 1
            ? "Diabetes"
            : prediction === 0
              ? "Tidak Diabetes"
              : `kelas ${modelResult.prediction}`;
        const probability = Number.isFinite(modelResult.probability_positive)
          ? ` (${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(modelResult.probability_positive * 100)}%)`
          : " (probabilitas tidak tersedia)";
        const icon = name === "Logistic Regression" ? "🌸" : "🌿";
        lines.push([
          { text: `${icon} ${name}: ` },
          { text: predictedLabel, bold: true },
          { text: probability },
        ]);
        return `${name}: ${predictedLabel}${probability}`;
      });
    const predictions = modelResults.map(([, value]) => Number(value.prediction));
    let summary = "Hasil kedua model berbeda: satu memprediksi diabetes dan satu memprediksi tidak diabetes.";
    if (predictions.every(value => value === 0)) {
      summary = "Kedua model memprediksi tidak diabetes.";
    } else if (predictions.every(value => value === 1)) {
      summary = "Kedua model memprediksi diabetes.";
    } else if (!predictions.every(value => value === 0 || value === 1)) {
      summary = "Lihat hasil kelas masing-masing model di atas.";
    }
    lines.push([{ text: `💡 ${summary}` }]);
    lines.push([{ text: "Persentase menunjukkan estimasi probabilitas diabetes (kelas 1) pada setiap model." }]);
    lines.push([{ text: "💗 Hasil ini hanya prediksi AI, bukan diagnosis medis." }]);
    const label = labels.join("; ");
    const answer = lines.map(parts => parts.map(part => part.text).join("")).join("\n\n");
    addMessage("Saya mengirim data untuk demo prediksi.", "user");
    addMessage(answer, "bot", { lines });
    try {
      saveHistory({ id: crypto.randomUUID(), label, models: result.models, date: new Date().toISOString() });
    } catch (error) {
      addMessage("Prediksi berhasil, tetapi riwayat tidak dapat disimpan di browser ini.");
    }
  } catch (error) {
    addMessage(
      `Prediksi belum berhasil: ${error.message} Pastikan backend lokal sudah berjalan dan kedua file model tersedia di folder models.`,
    );
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = '<span aria-hidden="true">➤</span> Prediksi Sekarang';
  }
});
