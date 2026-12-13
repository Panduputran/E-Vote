# Frontend Portal — IndoreETL (Indonesia Re)

> **Document Version:** `v1.0.0` (Enterprise Production Release)  
> **Terakhir Diperbarui:** November 2026  
> **Status:** Production Ready (Vite Client on Port 5173)  

Dokumentasi resmi antarmuka pengguna, arsitektur komponen, manajemen state global, dan integrasi backend API untuk **Insurance Bordero ETL & Cleansing Platform (IndoreETL)**.

---

## 1. Project Overview

### Frontend Functionality
Frontend ini beroperasi sebagai portal operasional dan **Cockpit Mapping UI** bagi operator, analis aktuaria, dan administrator Indonesia Re untuk:
* **Autentikasi & Otorisasi Terpadu (RS256):** Login aman menggunakan kredensial yang diverifikasi langsung oleh backend, proteksi rute ganda (`ADMIN` / `USER`), dan penanganan token sesi yang transparan.
* **Wizard Unggah Bordero & Mode Pemrosesan:** Mengunggah berkas bordero Excel (`.xlsx`, `.xls`) atau CSV dengan pilihan eksplisit mode **Overwrite** (ganti data dengan backup otomatis) atau **Append** (tambah data).
* **Inspeksi Header Cerdas & Auto-Matching:** Pencocokan kolom otomatis menggunakan algoritma *fuzzy bipartite token scoring* terhadap 4 kuadran baku Master IPR (Fire Premi 51 kolom, Fire Claim 43 kolom, Kredit Premi 11 kolom, Kredit Claim 9 kolom).
* **Visual Mapping Cockpit Kontras Tinggi:** Indikator merah tegas (`border-l-4 border-l-rose-500` + badge `* WAJIB DIISI`) untuk kolom wajib yang belum terpetakan, kuning untuk opsional kosong, dan hijau untuk terpetakan valid.
* **Pengelolaan Kolom Kustom Non-IPR:** Mengaktifkan dan mengedit tipe data kolom tambahan dari cedant tanpa kehilangan data berharga.
* **Manajemen Preset Pemetaan Kolom:** Memilih, menerapkan, mengunduh, dan menyimpan preset pemetaan kolom langsung ke PostgreSQL.
* **Pemrosesan Asinkron & Floating Job Widget:** Memantau progres pemrosesan berkas besar di latar belakang via widget mengambang di pojok layar (Pill & Expanded Card) dengan bahasa ramah bisnis.
* **Perlindungan Versi Data & Rollback 1-Klik:** Pratinjau baris data cadangan snapshot periode lama dan eksekusi pemulihan data instan.
* **Suite Validasi Treaty RU & Integrasi SAS Viya:**
  - Switcher Kategori Premi vs Klaim (`bordero_premi_fire_test` vs `bordero_claim_fire_test`).
  - Modal Konfigurasi Treaty Code (`ValidateTriggerModal.jsx`) dengan inferensi kode treaty (QS & Surplus) per UW Year dan kolom penentu (*determinant columns*).
  - Ekspor konfigurasi Treaty Code ke file Excel (.xlsx) rapi dengan formatting aktuaria.
  - Pemicuan pekerjaan validasi SAS Viya dengan kunci mutex global dan widget pemantau mengambang (`FloatingValidationWidget.jsx`).
* **Direktori Master Mapping (`/master-mapping`):** Direktori terpusat untuk memantau status pemetaan seluruh mitra cedant di satu tempat.
* **Matriks Checklist Pengiriman Bordero (`/submission-matrix`):** Memantau kepatuhan pengiriman berkas bordero kuartalan (Q1 - Q4) dari seluruh mitra asuransi.
* **Produktivitas & Kolaborasi Operator:**
  - Global Command Palette (`Ctrl+K` / `⌘K`) untuk navigasi kilat ke seluruh modul.
  - Catatan & Lampiran Operator (`Ctrl+J` / `⌘J`) untuk memo audit kolaboratif.
  - Panel Notifikasi Aktivitas Real-time di sisi kanan layar.
  - Pengaturan Preferensi Pengguna (Tema Dark/Light mode).
* **High-Performance Data Viewers (`FormFire.jsx` & `FormKredit.jsx`):** Kueri single-pass count untuk pagination sub-detik pada jutaan baris dan ekspor langsung kursor database ke streaming CSV (UTF-8 BOM).
* **Unified IPR Comparison Engine (`/form-ipr`):** Membandingkan format baku IPR terhadap variasi template riil dan skema database fisik dengan header freeze anti-bleed.
* **SAS Visual Analytics Keep-Alive Embed (`/dashboard`):** Iframe SAS dipertahankan di dalam DOM saat berpindah menu tanpa reload, menjaga sesi login dan filter laporan tetap utuh.

---

## 2. Core Technologies & Libraries

* **Framework:** React 19 (`react` ^19.2.7, `react-dom` ^19.2.7)
* **Build Tool:** Vite 8 (`vite` ^8.1.1, with `@vitejs/plugin-react` ^6.0.3)
* **Client-Side Routing:** React Router DOM v7 (`react-router-dom` ^7.18.2)
* **Styling Engine:** Tailwind CSS v4 (`tailwindcss` ^4.3.3, `@tailwindcss/postcss` ^4.3.3, `postcss` ^8.5.24)
* **Iconography:** Lucide React (`lucide-react` ^1.31.0) & Tabler Icons (`@tabler/icons-react` ^3.47.0)
* **Data Visualization:** Recharts (`recharts` ^3.10.1)
* **HTTP Client:** Axios (`axios` ^1.19.0)

---

## 3. Instalasi dan Setup

### 1. Masuk ke Direktori Frontend
```powershell
cd indonesiare-frontend
```

### 2. Instal Dependensi
```powershell
npm install
```

### 3. Konfigurasi Variabel Lingkungan (`.env`)
Salin berkas template konfigurasi:
```powershell
Copy-Item .env.example .env
```
Pastikan file `.env` mengarah ke backend port 8000:
```ini
VITE_API_BASE_TREATY_RU_URL=http://localhost:8000
```

### 4. Jalankan Development Server
```powershell
npm run dev
```
Akses portal melalui peramban: 👉 **`http://localhost:5173`**

### Perintah NPM yang Tersedia
| Perintah | Deskripsi |
|---|---|
| `npm run dev` | Menjalankan Vite development server dengan HMR di port `5173`. |
| `npm run build` | Mengompilasi dan mengoptimasi bundel produksi ke direktori `dist/`. |
| `npm run preview` | Menjalankan server web lokal untuk pratinjau hasil build pada port `4173`. |
| `npm run lint` | Menjalankan pemeriksaan kode statis menggunakan ESLint. |

---

## 4. Rute Aplikasi Frontend (v1.0.0)

| Rute Path | Komponen Halaman | Deskripsi Fungsi | Akses |
|---|---|---|---|
| `/login` | `LoginPage.jsx` | Halaman autentikasi split 2-kolom (RS256 JWT) | Publik |
| `/` | `RootRoute` | Pengarah otomatis: ke `/analytics` (auth) atau `/login` | Publik |
| `/analytics` | `AnalyticsPage.jsx` | Operational Analytics Dashboard (Recharts multi-interval) | Authenticated |
| `/dashboard` | `SasDashboard.jsx` | Embed SAS Visual Analytics dengan Keep-Alive DOM | Authenticated |
| `/upload` | `UploadBordero.jsx` | Wizard Pengunggahan Berkas, Mapping Cockpit & Mode Seleksi | Authenticated |
| `/validasi-bordero` | `ValidasiBordero.jsx` | Suite Validasi Treaty RU (Premi & Klaim) + SAS Viya Trigger | Authenticated |
| `/form/form-fire` | `FormFire.jsx` | Penampil Data Bordero Kebakaran (Per Cedant & Semua Cedant) | Authenticated |
| `/form/form-kredit` | `FormKredit.jsx` | Penampil Data Bordero Kredit (Per Cedant & Semua Cedant) | Authenticated |
| `/master-mapping` | `MasterMapping.jsx` | Direktori Master Pemetaan Kolom Seluruh Mitra Cedant | Authenticated |
| `/submission-matrix` | `SubmissionChecklist.jsx` | Matriks Checklist Kepatuhan Pengiriman Kuartal (Q1 - Q4) | Authenticated |
| `/history` | `HistoryPage.jsx` | Audit Trail Eksekusi ETL & Versi Backup Data (Rollback) | Authenticated |
| `/form-ipr` | `FormIpr.jsx` | Kamus Baku IPR & Matriks Komparasi Template Cedant | Authenticated |
| `/user-guide` | `UserGuide.jsx` | Panduan Pengguna Interaktif (Workflow, Validasi, Versioning) | Authenticated |
| `/users` | `UserManagement.jsx` | Portal Manajemen Pengguna & Hak Akses (RBAC) | Administrator |
