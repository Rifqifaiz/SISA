# DESIGN.md — Sistem Desain SISA

> Sumber kebenaran visual untuk aplikasi SISA. Jika agen menarik desain dari Stitch (MCP), **palet, tipografi, dan aturan di file ini tetap yang berlaku**. Nilai dari Stitch hanya boleh menambah (mis. layout, jarak per layar), tidak boleh mengganti warna di bawah.

## 1. Palet warna

### Warna inti
| Token | Hex | Nama | Pemakaian |
|---|---|---|---|
| `deep` | `#0B2B3C` | Portal Dalam | Header, judul, blok gelap, badge risiko Tinggi |
| `mid` | `#16697A` | Sinusoid Hati | Warna primer: tombol utama, ikon aktif, tautan, badge risiko Sedang |
| `light` | `#5FD3BC` | Regenerasi Sel | Aksen, highlight, progress, tab aktif, badge risiko Rendah |

### Gradasi utama
`linear-gradient(135deg, #0B2B3C 0%, #16697A 55%, #5FD3BC 100%)`
Dipakai untuk: splash, header beranda, tombol aksi besar, kartu hero.

### Netral dan UI
| Token | Hex | Pemakaian |
|---|---|---|
| `surface` | `#F7FAFB` | Latar seluruh aplikasi |
| `card` | `#FFFFFF` | Kartu, sheet, input |
| `text` | `#191C1D` | Teks utama |
| `text-2` | `#5B6B6E` | Teks sekunder, label |
| `text-3` | `#8A9A9D` | Placeholder, nonaktif |
| `line` | `#CFE3E6` | Border kartu dan input |
| `tint` | `#E8F5F3` | Latar chip, banner "data simulasi", kartu info |
| `tint-2` | `#C9F3EA` | Highlight lembut, latar ikon |
| `mid-dark` | `#114A5C` | State pressed tombol primer |

### Status
| Token | Hex | Pemakaian |
|---|---|---|
| `ok` | `#2FB58F` | Kolom AI "yakin", sukses |
| `warn` | `#E9B949` | Kolom AI "ragu/periksa", peringatan lembut |
| `warn-bg` | `#FDF5E3` | Latar kolom ragu/peringatan |
| `error` | `#D64545` | Hanya untuk error validasi |

### Badge risiko (selalu label teks + ikon, jangan warna saja)
| Risiko | Latar | Teks | Ikon (lucide) |
|---|---|---|---|
| Tinggi | `#0B2B3C` | putih | `ShieldAlert` |
| Sedang | `#16697A` | putih | `Shield` |
| Rendah | `#5FD3BC` | `#0B2B3C` | `ShieldCheck` |

### Grafik (urutan seri)
`#0B2B3C`, `#16697A`, `#2E8F95`, `#5FD3BC`, `#A8E8DB`, `#C9F3EA`

### Efek
- Kaca di atas gradasi: latar `rgba(255,255,255,0.12)`, border `rgba(255,255,255,0.18)`, teks putih.
- Bayangan kartu: `0 4px 16px rgba(11,43,60,0.08)`; terangkat: `0 8px 24px rgba(11,43,60,0.14)`.

**Larangan:** jangan memakai warna di luar daftar ini (tidak ada merah/oranye/ungu tambahan).

## 2. Tipografi — Poppins (Google Fonts), fallback `system-ui, sans-serif`
| Gaya | Ukuran / tinggi baris (px) | Bobot |
|---|---|---|
| Display (splash) | 32 / 40 | 700 |
| H1 judul layar | 22 / 30 | 600 |
| H2 judul kartu | 17 / 24 | 600 |
| Body | 15 / 22 | 400 |
| Body kecil | 13 / 18 | 400 |
| Label/chip | 12 / 16 | 500, letter-spacing 0.3px |
| Angka KPI | 28 / 34 | 700, warna `deep` |

## 3. Bentuk, jarak, komponen
- Grid 8 px. Padding layar 20 px. Jarak antarkartu 12–16 px.
- Radius: kartu 16, tombol 14, input 12, chip/badge 999 (pill), bottom sheet 24 (atas).
- Tombol primer: tinggi 52, latar `mid` (gradasi untuk aksi utama beranda), teks putih 15/600. Sekunder: outline `mid` 1,5 px. Tombol teks: warna `mid`.
- Area sentuh minimal 44 × 44. Kontras teks minimal WCAG AA.
- Input: latar putih, border `line`; fokus border `mid` + ring `tint-2`.
- Bottom navigation: putih, ikon 22, aktif warna `mid` dengan indikator pill `tint`.
- Header beranda: gradasi utama, sudut bawah membulat 24, teks putih.
- Banner "Prototipe · Data simulasi": tipis di atas layar, latar `tint`, teks `text-2` 12 px.
- Toast: muncul dari bawah, latar `deep`, teks putih, ikon `light`.
- Animasi 200–250 ms (fade/slide). Garis pindai kamera bergerak naik-turun warna `light`.
- Ikon: `lucide-react`, stroke 2 (Pill, ScanLine, Camera, QrCode, Recycle, Package, LayoutDashboard, MapPin, Bell, ShieldAlert, Leaf, Droplets, ChevronRight).

## 4. Logo
Kotak membulat berisi tiga lengkung/titik yang membentuk siklus (Cegah–Pilah–Olah), diisi gradasi `#5FD3BC → #C9F3EA` di atas latar gelap, atau gradasi utama di atas latar terang. Wordmark "SISA" Poppins 700, letter-spacing 1px.

## 5. Tailwind config (tempel ke `tailwind.config.js` → `theme.extend`)
```js
colors: {
  deep: '#0B2B3C', mid: '#16697A', light: '#5FD3BC', 'mid-dark': '#114A5C',
  surface: '#F7FAFB', card: '#FFFFFF', ink: '#191C1D', 'ink-2': '#5B6B6E', 'ink-3': '#8A9A9D',
  line: '#CFE3E6', tint: '#E8F5F3', 'tint-2': '#C9F3EA',
  ok: '#2FB58F', warn: '#E9B949', 'warn-bg': '#FDF5E3', error: '#D64545',
  chart: { 1: '#0B2B3C', 2: '#16697A', 3: '#2E8F95', 4: '#5FD3BC', 5: '#A8E8DB', 6: '#C9F3EA' },
},
fontFamily: { sans: ['Poppins', 'system-ui', 'sans-serif'] },
borderRadius: { card: '16px', btn: '14px', input: '12px', sheet: '24px' },
boxShadow: {
  card: '0 4px 16px rgba(11,43,60,0.08)',
  lift: '0 8px 24px rgba(11,43,60,0.14)',
},
backgroundImage: {
  'sisa-grad': 'linear-gradient(135deg, #0B2B3C 0%, #16697A 55%, #5FD3BC 100%)',
},
```

## 6. Layout layar (diturunkan langsung dari spesifikasi)

> **Catatan sumber:** Tahap desain Stitch tidak bisa dijalankan karena Stitch MCP gagal tersambung (endpoint 404) selama pengerjaan. Layout di bawah ini **bukan tarikan dari Stitch**. Layout diturunkan langsung dari SISA_SPEC.md §4 dan aturan DESIGN.md §1–5, lalu diperiksa di 390 × 844. Bila proyek Stitch "SISA" dibuat nanti, bagian ini menjadi acuan pembanding. Palet, tipografi, dan aturan di §1–5 tidak berubah.

### Kerangka umum (semua layar)
- Urutan vertikal: **banner demo** (tint, 12 px, tinggi ±24) → **header** → **area gulir** → **footer aksi** (opsional) → **bottom nav** (opsional). Hanya area tengah yang bergulir; header, footer, dan nav menempel.
- **Header standar**: putih, border bawah `line`, tinggi min 64. Kiri tombol kembali 44×44, tengah judul H1 22/30 (`deep`), baris kedua chip pilar (CEGAH/PILAH/OLAH, 11 px, `tint`/`mid`) dan/atau subjudul `text-2` 13 px yang boleh terbungkus. Kanan ikon **Ganti peran** (Users, 44×44) di setiap layar.
- **Header gradasi** (Pemilih peran, Beranda, Warga): gradasi utama, sudut bawah 24, padding 20, logo kaca 36–48, ikon Ganti peran gaya kaca.
- **Footer aksi**: putih, border atas, padding 20/12, satu tombol 52 lebar penuh.
- Padding layar 20; jarak antarkartu 12–16; kartu radius 16 + `shadow-card`; baris daftar dalam kartu dipisah garis `line`.
- Toast: `deep`, ikon `light`, mengambang 92 px dari bawah, 2,6 detik.
- Sheet bawah: radius atas 24, pegangan 40×6, latar redup `deep/40`.

### Per layar
| Layar | Struktur dan komposisi |
|---|---|
| A1 Splash | Gradasi penuh. Logo kaca 104 di tengah → "SISA" Display 32 → nama panjang 13 px → pill kaca "Cegah – Pilah – Olah". Dua lingkaran garis dekoratif. Pill "Prototipe · Data simulasi" di bawah (latar `deep/40`). Lanjut otomatis 1,5 detik / tap. |
| A2 Pemilih peran | Header gradasi (logo + kutipan "Sampah obat adalah data kesehatan…") → H1 "Masuk sebagai" → 3 kartu peran (ikon 56 dalam kotak `tint-2` radius 16, judul H2, 1 kalimat, chevron) → tautan teks "Tentang SISA". |
| B1 Login | Kartu dengan kepala gradasi (logo, "Apotek mitra SISA") + formulir 3 input (kode, nama, PIN terisi) + tombol primer "Masuk" + catatan "tanpa validasi". |
| B2 Beranda | Header gradasi (logo+wordmark, Ganti peran, sapaan H1, nama apotek, pill tanggal kaca) → **grid 2 kolom** tombol aksi besar gradasi (min 156 tinggi: ikon kaca kiri-atas, chip pilar kanan-atas, judul H2 + subjudul di bawah) → tombol outline "Setor Blister Kosong" (60 tinggi) → "Hari ini": 2 StatCard + kartu lebar "Berat drop box per jalur (kg)" (3 sel) + kartu "Blister kosong" → "Entri terakhir" (5 baris, tautan "Lihat semua") → bottom nav 4 item. |
| B3 CEGAH | Stepper 3 segmen (batang 6 px + "Langkah n dari 3 · …"). L1: input cari + daftar "ANTIBIOTIK" lalu "OBAT LAIN" (badge risiko di kanan). L2: kartu obat (+ "Ganti") → chip frekuensi 4 kolom (1×1…4×1) → NumberField lama terapi → NumberField jumlah → kartu hitung "frekuensi × hari" + kotak `warn-bg` bila beda. L3: 3 baris checklist besar (kotak centang 24). Hasil: banner `tint` sukses → kartu QR 188 + kode mono 22 → tabel ringkasan → "Tampilkan ke pasien" (gradasi) + "Cetak (simulasi)" (outline) → footer "Selesai". Overlay pasien: putih penuh, QR 260, kode 26. |
| B4 PILAH | Stepper 4 segmen. Kamera: viewfinder `deep` rasio 16:11 dengan 4 sudut bidik `light`, garis pindai bergerak, pill teks bawah → 2 tombol outline bertumpuk (kamera, barcode 2D) → "Foto contoh" grid 4×2 kartu ilustrasi kemasan. Membaca: viewfinder berisi ilustrasi + garis pindai + skeleton 6 kolom. Formulir: kartu ringkas (thumbnail + chip sumber + "Foto sudah dihapus") → blok `deep` "AI membantu membaca, apoteker yang memutuskan." → hitungan kolom perlu diperiksa → kartu 6 ConfidenceField (tag Yakin/Periksa/Diperiksa, kolom ragu berlatar `warn-bg` + petunjuk) → catatan privasi `tint` → footer "Saya sudah memeriksa". Tanya warga: 4 kartu (diterima + "Ada QR SISA", sisa, alasan grid 2×3 tombol 52, kecamatan). Klasifikasi: kartu bersegmen (judul + RiskBadge md, kotak golongan ATC + aturan prefiks, instruksi wadah blok `deep`/`mid`, instruksi kemasan 2 baris `tint`, catatan sisa besar `warn-bg`, kalimat indikasi, catatan tabel aturan) → tabel ringkasan → footer "Simpan" gradasi. |
| B5 OLAH | Paragraf pengantar → kartu input (segmented kg/lembar, input besar 56, chip sumber 2 kolom) → kartu "Alur OLAH" vertikal (3 langkah berikon + 2 kotak hasil `deep`/`mid`) + label `warn-bg` SNI → footer "Catat". |
| B6 Riwayat | Header tanpa kembali (subjudul jumlah entri) → panel filter putih: 2 baris chip (pilar, risiko) → grup per hari (label huruf besar 12) berisi kartu daftar. Baris: ikon pilar 40 `tint-2`, nama + badge "Baru" + RiskBadge rata kanan, baris kedua "PILAR · jam · ringkasan". |
| B6a Detail | Kartu judul (chip pilar, H1, RiskBadge md, waktu) → tabel kunci-nilai → (PILAH) kartu jalur + catatan; (CEGAH) kartu QR 168; (OLAH) kartu alur. |
| B7 Profil | Kartu avatar gradasi + nama apoteker → tabel data apotek → info pengembangan → daftar tautan (Tentang, Reset) → "Keluar" outline. |
| C1–C3 Warga | Header gradasi "SISA untuk Warga" + subjudul. C1: kartu obat (ilustrasi, zat aktif H1, chip aturan/lama/kode, "Hari ke-n dari N" + bar progres `light`) → blok `deep` "Habiskan meski sudah merasa baik" → kartu jadwal hari ini (tombol dosis 64 tinggi) → kartu semua jadwal (bulatan 44 per dosis) → tautan kembalikan → kartu putus-putus Poin SISA. C2: langkah bernomor → ilustrasi peta 176 tinggi (pin bernomor) → kartu apotek (nomor, jarak, jam + status, tombol "Petunjuk arah (simulasi)"). C3: 3 kartu geser snap (ikon gradasi 64, "KARTU n DARI 3", H1, isi) + navigasi titik dan panah. Bottom nav 3 item. |
| D1 Dasbor | Header (subjudul wajib, terbungkus utuh) → panel filter: badge akses `deep` + chip "+n entri dari demo" → chip wilayah (wrap) → segmented 30/90 hari → info "jumlah laporan" → grid KPI 2 kolom + kartu berat per jalur → 4 kartu grafik → grid kecamatan 3 kolom (ramp `tint-2`→`deep`, angka di sel, legenda "sedikit–banyak") → tombol "Unduh CSV" / "Unduh PDF" → ulang kalimat wajib. |
| A3 Tentang | Kartu gradasi → diagram siklus SVG (3 node + dasbor di tengah, panah, "data kembali" putus-putus) + penjelasan → tabel aturan ATC dengan RiskBadge → tabel batasan → tim → "Reset data demo". |

### Grafik (warna dari §1, urutan divalidasi)
- Palet merek monokrom sehingga tidak lolos uji kategorikal penuh. Kompensasinya: celah putih 2 px antarsegmen, legenda dengan nilai, label langsung, dan tooltip.
- Donat alasan (warna tetap per alasan, bukan per peringkat): Sudah sembuh `#0B2B3C`, Berlebih saat beli `#5FD3BC`, Lupa `#16697A`, Diganti dokter `#A8E8DB`, Efek samping `#2E8F95`, Lainnya `#C9F3EA`.
- Batang bertumpuk jalur: B3 risiko tinggi `#0B2B3C`, B3 umum `#16697A`, daur ulang `#5FD3BC`, blister → OLAH `#C9F3EA`.
- Seri tunggal (batang golongan, garis tren): `#16697A`, batang tebal ≤ 20, ujung membulat 4, garis 2 px, titik r 4 dengan cincin putih 2.
