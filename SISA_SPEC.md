# SISA_SPEC.md — Spesifikasi Prototipe Aplikasi HP SISA

> Dokumen ini adalah sumber kebenaran **fitur, alur, data, dan aturan isi**. Untuk warna, font, dan komponen, ikuti **DESIGN.md**. Untuk tampilan per layar, ikuti desain di proyek Stitch **"SISA"** (ditarik lewat Stitch MCP). Jika ada konflik: isi/aturan → SISA_SPEC.md; warna/font → DESIGN.md; layout → Stitch.

## 0. Tujuan
Prototipe aplikasi HP yang bisa diklik untuk gagasan **SISA**, dilampirkan sebagai **QR code** di proposal Lomba Gagasan Inovasi EcoFest FMIPA UI 2026 (tema "Dari Limbah Jadi Solusi", subtema "Limbah Tekstil dan Lainnya") dan didemokan ke juri (akademisi dan praktisi lingkungan, bukan orang farmasi). Waktu sangat terbatas: utamakan layar **P0**, mulus, dan bisa dibuka dari link publik.

## 1. Teknologi
- **React + Vite + TypeScript + Tailwind CSS**, `react-router-dom` (HashRouter agar aman di hosting statis), `lucide-react`, `recharts`.
- QR: `qrcode.react` (QR asli berisi URL halaman warga, mis. `/#/warga/SISA-7F3K`).
- Font Poppins via Google Fonts di `index.html`.
- **Mobile-first**: di layar ≥ 500 px, tampilkan aplikasi di bingkai HP 390 × 844 di tengah (latar `surface`); di HP asli tampil layar penuh. Tambahkan meta viewport dan manifest PWA sederhana (nama "SISA", warna tema `#16697A`).
- Tanpa backend, tanpa API key, tanpa login sungguhan. State global dengan React Context + `useReducer`, disimpan ke `localStorage` (kunci `sisa-demo-v1`) dengan tombol **"Reset data demo"** di Profil/Tentang.
- Harus lolos `npm run build` tanpa error dan bisa di-deploy statis (Vercel, Netlify, atau Firebase Hosting).

### Struktur folder (di dalam folder proyek `SISA/`)
```
SISA/
├─ DESIGN.md
├─ SISA_SPEC.md
├─ index.html
├─ tailwind.config.js
├─ src/
│  ├─ main.tsx, App.tsx (router + PhoneFrame)
│  ├─ data/ products.ts, rules.ts, seed.ts, pharmacies.ts
│  ├─ store/ SisaContext.tsx
│  ├─ components/ PhoneFrame, DemoBanner, BottomNav, RiskBadge, ConfidenceField, StatCard, Toast, Logo, PackIllustration, Stepper
│  └─ screens/
│     ├─ common/ Splash, RolePicker, About
│     ├─ apoteker/ Login, Home, Cegah, Pilah, Olah, History, EntryDetail, Profile
│     ├─ warga/ Reminder, ReturnPoints, Education
│     └─ pemantau/ Dashboard
```

## 2. Konteks produk (pahami sebelum membangun)
**SISA = Sistem Inteligensi Sampah Obat** untuk **Mencegah, Memilah, dan Mengolah** obat sisa rumah tangga. Slogan **"Cegah – Pilah – Olah"**. Kalimat jual: *"Sampah obat adalah data kesehatan yang selama ini kita bakar."*

Masalah: obat terdeteksi di sejumlah perairan Indonesia dengan sumber beragam (ekskresi, fasyankes, industri, peternakan, obat sisa). SISA menangani bagian yang **paling bisa dicegah**: obat sisa yang tersimpan di rumah tangga, terutama antibiotik (risiko resistansi antimikroba/AMR). Program take-back BPOM "Ayo Buang Sampah Obat" (ABSO) sudah ada sejak 2019, tetapi berhenti pada pemusnahan: belum ada pencegahan di hulu, pemilahan berbasis risiko, dan pemanfaatan data berkelanjutan.

| Pilar | Titik | Yang terjadi |
|---|---|---|
| **CEGAH** | Penyerahan antibiotik di apotek | Apoteker mencatat jumlah diserahkan, konseling menuntaskan obat, memberi **QR** ke pasien (pengingat + lokasi pengembalian) |
| **PILAH** | Drop box apotek mitra ABSO | Foto kemasan → AI membaca → **apoteker konfirmasi** → klasifikasi risiko lewat **tabel aturan ATC (bukan AI)** → instruksi wadah. Kemasan sekunder (dus, brosur) dipisah untuk daur ulang; kemasan primer tetap limbah B3 |
| **OLAH** | Blister kosong rumah tangga | Dikumpulkan (apotek/bank sampah) → **mitra pengolah berizin** → foil aluminium jadi **tawas/aluminium sulfat** (koagulan penjernih air), PVC ke pendaur ulang |

Data CEGAH + PILAH masuk ke **satu dasbor sinyal dini** (bukan prevalensi). Kebaruan = **integrasi** titik penyerahan dan pengembalian obat dalam satu siklus data + jalur valorisasi blister; bukan teknologi baru.

## 3. Peran
1. **Apoteker/TTK**: operator utama.
2. **Warga**: tanpa instal, tanpa login, tanpa identitas; membuka halaman dari QR.
3. **Pemantau** (Dinkes/BPOM/IAI/apotek): dasbor baca saja.
Layar awal punya pemilih peran; setiap layar punya ikon di header untuk kembali ke pemilih peran.

## 4. Layar dan fitur
P0 = wajib · P1 = sebaiknya · P2 = tampil sebagai "Segera hadir / pengembangan".

### A. Umum
- **A1 Splash (P0)** `/`: gradasi utama, logo, tagline "Cegah – Pilah – Olah", teks kecil "Prototipe · Data simulasi"; lanjut otomatis 1,5 detik atau tap.
- **A2 Pemilih peran (P0)** `/peran`: tiga kartu besar ("Apoteker / TTK", "Warga", "Pemantau (Dinkes/BPOM)") + ikon + 1 kalimat; tautan "Tentang SISA".
- **A3 Tentang SISA (P1)** `/tentang`: diagram siklus CEGAH → PILAH → OLAH → data kembali ke CEGAH; cara klasifikasi (tabel aturan §5.2); tabel batasan prototipe (§8); tim: Mohammad Rifqi Faiz (Farmasi UI), Kelvin Ricardo (Farmasi UI), Azahra Arifiani (FEB UI); tombol "Reset data demo".
- **DemoBanner** di semua layar: "Prototipe · Data simulasi".

### B. Apoteker / TTK
- **B1 Login (P0)**: kode `APT-DPK-014`, nama "Apotek Sehat Margonda, Depok", PIN terisi otomatis, tombol "Masuk" (tanpa validasi).
- **B2 Beranda (P0)**: sapaan + nama apotek + tanggal; dua tombol aksi besar **"Serahkan Antibiotik" (CEGAH)** dan **"Catat Obat Sisa" (PILAH)**; tombol lebih kecil **"Setor Blister Kosong" (OLAH)**; kartu statistik hari ini (kemasan dicatat, antibiotik diserahkan + QR, berat drop box per jalur kg, blister kosong kg); 5 entri terakhir (tap → detail); bottom nav: Beranda · Riwayat · Dasbor · Profil.
- **B3 CEGAH – Serahkan Antibiotik (P0)**, wizard 3 langkah + progress:
  1. Cari/pilih obat (antibiotik di urutan atas).
  2. Jumlah diserahkan, aturan pakai (mis. 3×1), lama terapi (hari) → hitung otomatis "jumlah seharusnya = frekuensi × hari"; bila berbeda tampil peringatan lembut: "Jumlah berbeda dari kebutuhan terapi. Pastikan sesuai resep."
  3. Checklist konseling (wajib semua): "Diminum sampai habis meski sudah membaik", "Jangan disimpan untuk dipakai lagi atau diberikan ke orang lain", "Kembalikan sisa ke apotek, jangan dibuang ke tempat sampah/toilet".
  Hasil: **QR asli** (URL halaman warga) + kode singkat (mis. `SISA-7F3K`), ringkasan obat, tombol "Tampilkan ke pasien", "Cetak (simulasi)", "Selesai". Simpan entri CEGAH.
- **B4 PILAH – Catat Obat Sisa (P0)**, alur utama demo:
  1. **Kamera simulasi**: viewfinder dengan sudut bidik, teks "Arahkan ke kemasan atau barcode 2D". Opsional: tombol "Gunakan kamera" memakai `<input type="file" accept="image/*" capture="environment">` hanya untuk menampilkan foto (hasil baca tetap simulasi, dipilih acak). Galeri 6–8 foto contoh berupa ilustrasi kotak obat SVG berisi nama obat; tombol "Pindai barcode 2D" memilih produk acak.
  2. Animasi "AI membaca…" 1–2 detik (skeleton + garis pindai).
  3. **Formulir hasil AI**: nama dagang, zat aktif, kekuatan, bentuk sediaan, nomor bets, kedaluwarsa. Tiap kolom punya indikator **hijau = yakin**, **kuning = ragu/periksa**; beberapa contoh punya 1–2 kolom kuning (mis. kedaluwarsa pada blister mengilap). Semua kolom bisa diedit. Wajib tombol **"Saya sudah memeriksa"** sebelum lanjut. Teks kecil: "AI membantu membaca, apoteker yang memutuskan." Catatan privasi: "Tanpa nama dan nomor telepon. Foto dihapus setelah dibaca. Yang disimpan: zat aktif, golongan, kekuatan, sisa/jumlah diterima, status kedaluwarsa, alasan, kecamatan, tanggal."
  4. Pertanyaan ke warga (tombol besar): "Berapa jumlah yang dulu diterima?" (angka, atau tombol "Ada QR SISA" yang mengisi otomatis dari entri CEGAH), "Berapa sisa sekarang?", dan "Kenapa tidak dihabiskan?": Sudah sembuh · Efek samping · Lupa · Diganti dokter · Berlebih saat beli · Lainnya.
  5. **Kartu klasifikasi**: RiskBadge + golongan ATC + instruksi wadah dengan ikon (mis. "Masukkan ke Wadah B3 Khusus: Antibiotik/Hormon/Sitotoksik"); instruksi kemasan: "Pisahkan dus & brosur → Wadah Daur Ulang", "Blister/botol tetap ikut wadah B3". Bila antibiotik dan sisa ≥ 50% dari jumlah diterima: "Sisa besar: indikasi terapi tidak dituntaskan. Interpretasi sisa adalah indikasi, bukan diagnosis."
  6. **Simpan** → toast "Tersimpan · ±30 detik" → beranda, statistik bertambah.
- **B5 OLAH – Setor Blister Kosong (P1)**: berat (kg) atau jumlah lembar, sumber (warga langsung / bank sampah), tombol "Catat". Kartu alur: Blister kosong → Mitra pengolah berizin → Foil aluminium → Tawas (koagulan) · PVC → daur ulang. Label: "Skala lab; mutu tawas belum memenuhi seluruh SNI, masih dioptimasi."
- **B6 Riwayat (P0)**: semua entri, filter chip per pilar dan risiko, tap → **B6a Detail entri**.
- **B7 Profil (P2)**: data apotek, apoteker penanggung jawab, "Reset data demo", "Keluar".
- **B8 Draf laporan efek samping (P2)**: bila alasan "Efek samping", tombol "Buat draf laporan efek samping (pengembangan)" → layar "Segera hadir".

### C. Warga (dibuka dari QR, rute `/#/warga/:kode`)
- **C1 Pengingat obat (P0)**: nama obat dari kode QR (kode tak dikenal → contoh Amoksisilin 3×1, 5 hari); jadwal minum, progress hari ke-n dari N, tap untuk menandai dosis; pesan "Habiskan meski sudah merasa baik".
- **C2 Cara mengembalikan sisa (P0)**: 4–5 apotek mitra simulasi di Depok/Jakarta (jarak, jam buka), ilustrasi peta (bukan peta asli), tombol "Petunjuk arah (simulasi)".
- **C3 Edukasi (P1)**: 3 kartu geser: jangan buang obat ke toilet/tempat sampah; jangan simpan antibiotik; apa yang terjadi dengan obat yang dikembalikan (Cegah–Pilah–Olah).
- **C4 Poin SISA (P2)**: "Usulan pengembangan: poin dapat ditukar konsultasi atau diintegrasikan dengan bank sampah."

### D. Pemantau
- **D1 Dasbor Sinyal Dini (P0)** `/pemantau`, subjudul wajib **"Sinyal dini, bukan prevalensi · Data simulasi"**:
  - Filter wilayah (Depok, Jakarta Selatan, Jakarta Timur, Bogor) dan rentang (30/90 hari).
  - KPI: total kemasan dipilah, antibiotik dikembalikan, berat per jalur (kg), blister kosong (kg), QR CEGAH diterbitkan.
  - Batang: golongan antibiotik paling sering tersisa. Donat: alasan tidak dihabiskan. Garis: tren kemasan per minggu. Batang bertumpuk: berat per jalur (B3 risiko tinggi, B3 umum, daur ulang kemasan sekunder, blister → OLAH).
  - Grid kecamatan dengan intensitas warna berlabel **"jumlah laporan"** (bukan "tingkat kasus").
  - "Unduh CSV" (boleh benar-benar mengunduh CSV dari state) dan "Unduh PDF" (toast "Simulasi unduhan").
- **D2 Akses berjenjang (P2)**: badge "Dinkes Kota Depok · Baca saja".

## 5. Data dan logika

### 5.1 `products.ts` (nama dagang **fiktif**, jangan merek asli)
| Nama dagang fiktif | Zat aktif | Kekuatan/bentuk | ATC | Risiko |
|---|---|---|---|---|
| Amoxa 500 | Amoksisilin | 500 mg kapsul | J01CA04 | Tinggi |
| Cefixa 100 | Sefiksim | 100 mg kapsul | J01DD08 | Tinggi |
| Ciproxa 500 | Siprofloksasin | 500 mg tablet | J01MA02 | Tinggi |
| Azitra 500 | Azitromisin | 500 mg tablet | J01FA10 | Tinggi |
| Metrona 500 | Metronidazol | 500 mg tablet | J01XD01 | Tinggi |
| Deksa 0,5 | Deksametason | 0,5 mg tablet | H02AB02 | Tinggi (hormon) |
| Ibufen 400 | Ibuprofen | 400 mg tablet | M01AE01 | Sedang |
| Mefena 500 | Asam mefenamat | 500 mg tablet | M01AG01 | Sedang |
| Amlodi 5 | Amlodipin | 5 mg tablet | C08CA01 | Sedang |
| Metfo 500 | Metformin | 500 mg tablet | A10BA02 | Sedang |
| Parasa 500 | Parasetamol | 500 mg tablet | N02BE01 | Rendah |
| VitaC 500 | Vitamin C | 500 mg tablet | A11GA01 | Rendah |
| Antasa Sirup | Antasida | suspensi | A02AD | Rendah |

### 5.2 `rules.ts` — klasifikasi deterministik berdasarkan prefiks ATC (**bukan AI**)
- `J01`, `G03`, `H02`, `L01` → **Tinggi** → Wadah B3 khusus (antibiotik/hormon/sitotoksik).
- Obat keras lain (`M01`, `C`, `A10`, `N05`, `N06`) → **Sedang** → Wadah B3 obat umum.
- Obat bebas/suplemen (`N02BE`, `A11`, `A02`) → **Rendah** → Wadah B3 obat umum.
- Kemasan sekunder → daur ulang; kemasan primer → ikut wadah B3; blister kosong rumah tangga → OLAH.
- Teks di aplikasi: "Klasifikasi memakai tabel aturan yang dapat diaudit. Tabel ini contoh untuk prototipe dan perlu divalidasi apoteker."

### 5.3 `seed.ts`
±300 entri simulasi untuk 90 hari terakhir di 4 wilayah. Antibiotik ±10–20% dari kemasan; alasan terbanyak "Sudah sembuh", lalu "Berlebih saat beli" dan "Lupa". Gunakan seed acak tetap (deterministik) agar tampilan konsisten tiap dibuka. Entri baru dari B3/B4/B5 langsung menambah beranda dan dasbor.

## 6. Aturan isi dan klaim (WAJIB)
**Jangan pernah menulis di aplikasi:**
- SISA adalah "AI pertama" untuk memilah obat sisa.
- Data ABSO belum pernah dianalisis.
- Tawas dari blister memenuhi SNI.
- Kemasan primer obat tidak perlu dimusnahkan sebagai limbah B3.
- Pembuangan obat sembarangan adalah sumber utama obat di sungai.
- Dasbor menunjukkan kondisi atau **prevalensi** wilayah.
- **Angka akurasi AI** apa pun.
- SISA mengurangi ekskresi obat dari terapi yang memang diperlukan.

**Wajib tampil:**
- "Prototipe · Data simulasi" (banner + dasbor).
- "AI membantu membaca, apoteker yang memutuskan" (PILAH).
- "Sinyal dini, bukan prevalensi" (dasbor).
- "Mutu tawas belum memenuhi seluruh SNI, masih dioptimasi" (OLAH).
- "Interpretasi sisa adalah indikasi, bukan diagnosis" (kartu klasifikasi).

Bahasa antarmuka: Bahasa Indonesia baku tapi ramah.

## 7. Skenario demo (±2 menit, harus mulus)
1. Splash → Apoteker → Masuk.
2. Serahkan Antibiotik: Amoxa 500, 3×1, 5 hari, diserahkan 15 kapsul → centang konseling → QR muncul.
3. Catat Obat Sisa → foto "Cefixa 100" → AI membaca (1 kolom kuning) → koreksi + konfirmasi → diterima 10, sisa 6, "Sudah sembuh" → Risiko Tinggi, wadah B3 khusus, pisahkan dus, catatan indikasi → Simpan.
4. Setor Blister Kosong 0,4 kg → alur OLAH.
5. Peran Warga → pengingat + apotek terdekat (atau pindai QR dari langkah 2 dengan HP).
6. Peran Pemantau → dasbor, angka bertambah.

## 8. Batasan prototipe (tabel di layar Tentang)
| Komponen | Status |
|---|---|
| Formulir, klasifikasi risiko, dasbor | Prototipe berfungsi (data simulasi) |
| Pembacaan foto oleh AI | Disimulasikan; akurasi belum diuji |
| Penghitungan tablet otomatis dari foto | Pengembangan lanjutan |
| Integrasi barcode 2D BPOM / basis data resmi | Usulan pengembangan |
| Laporan efek samping (farmakovigilans) | Usulan pengembangan |

## 9. Checklist selesai
- [ ] Semua layar P0 ada dan terhubung; tidak ada tombol mati.
- [ ] Warna/font/radius sesuai DESIGN.md; tidak ada warna di luar daftar.
- [ ] Rapi di 390 × 844 dan HP asli; tidak ada teks terpotong atau scroll horizontal.
- [ ] Kalimat wajib §6 tampil; tidak ada klaim terlarang.
- [ ] Entri baru langsung memengaruhi beranda dan dasbor; "Reset data demo" berfungsi.
- [ ] QR CEGAH berisi URL `/#/warga/<kode>` yang bisa dibuka di HP setelah deploy.
- [ ] `npm run build` sukses; siap deploy statis.
