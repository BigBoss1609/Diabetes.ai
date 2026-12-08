# DiabetesAI Flask starter

## Menjalankan (Python 3.11 atau 3.12 direkomendasikan)

```bash
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

Buka http://127.0.0.1:5000

## Penting
- Kedua model disimpan dengan scikit-learn 1.6.1. Jangan gunakan versi lain tanpa pengujian.
- Kategori numerik telah diambil dari `OneHotEncoder.categories_` pada kedua model.
- Label deskriptif untuk kode numerik belum diverifikasi terhadap kamus dataset asli. Oleh karena itu formulir menampilkan `Kode N` agar tidak mengarang arti.
- `CHOL_STATUS` memakai tujuh string kategori persis seperti yang ada dalam model.
- Kedua model memiliki kelas `[0,1]`, tetapi makna kelas perlu dicek terhadap target saat pelatihan.
- Ini merupakan aplikasi prediksi, bukan chatbot generatif; chat interaktif perlu diintegrasikan secara terpisah.
- Jangan memuat joblib dari sumber yang tidak dipercaya: format ini dapat mengeksekusi kode saat dimuat.
- Jangan gunakan Flask `debug=True` pada server publik.
