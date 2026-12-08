# SISA · Prototipe Aplikasi HP

Prototipe klik untuk gagasan **SISA (Sistem Inteligensi Sampah Adaptif)**: Cegah – Pilah – Olah.
Semua data adalah simulasi. Tanpa backend, tanpa login sungguhan.

- Spesifikasi fitur dan aturan isi: `SISA_SPEC.md`
- Sistem desain (warna, font, layout): `DESIGN.md`

## Menjalankan di komputer

Butuh Node.js 18 atau lebih baru.

```bash
npm install
npm run dev        # buka http://localhost:5173
npm run build      # hasil statis di folder dist/
npm run preview    # cek hasil build di http://localhost:4173
```

Di layar lebar, aplikasi tampil dalam bingkai HP 390 × 844. Di HP asli, aplikasi tampil layar penuh.

## Deploy agar dapat link publik (untuk QR proposal)

Aplikasi memakai HashRouter, jadi cukup hosting statis tanpa pengaturan rewrite.

### Opsi A: Vercel (paling cepat)
```bash
npm i -g vercel
vercel            # pertama kali: login, terima pengaturan bawaan (Vite terdeteksi otomatis)
vercel --prod     # link produksi, mis. https://sisa-xxxx.vercel.app
```
Alternatif tanpa CLI: unggah folder ke GitHub → vercel.com → **Add New Project** → impor repo → **Deploy**.

### Opsi B: Firebase Hosting
```bash
npm i -g firebase-tools
firebase login
firebase projects:create sisa-ecofest   # atau pakai proyek yang sudah ada
npm run build
firebase deploy --only hosting --project sisa-ecofest
# link: https://sisa-ecofest.web.app
```
`firebase.json` sudah disiapkan (folder publik `dist`).

### Setelah deploy
1. Buka link publik → buat QR dari link itu untuk proposal (link ke halaman awal, mis. `https://…/#/`).
2. QR di layar CEGAH otomatis berisi link publik halaman warga (`…/#/warga/SISA-XXXX?…`) karena dibentuk dari alamat situs yang sedang dibuka.

## Skenario demo (±2 menit)
1. Splash → **Apoteker / TTK** → **Masuk**.
2. **Serahkan Antibiotik** → Amoxa 500 → 3×1, 5 hari, 15 kapsul → centang 3 poin → **Terbitkan QR**.
3. **Catat Obat Sisa** → foto contoh **Cefixa 100** → kolom kedaluwarsa kuning → koreksi → **Saya sudah memeriksa** → diterima 10, sisa 6, **Sudah sembuh** → kartu klasifikasi → **Simpan**.
4. **Setor Blister Kosong** → 0,4 kg → **Catat**.
5. Ganti peran → **Warga** (pengingat + apotek terdekat), atau pindai QR dari langkah 2 dengan HP.
6. Ganti peran → **Pemantau** → angka dasbor bertambah.

**Reset data demo**: Profil atau Tentang SISA → Reset data demo.
