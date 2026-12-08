import type { Product } from '../data/products';
import { OWN_PHARMACY } from '../data/pharmacies';
import { fmtDateLong, fmtNum } from './format';
import type { CegahEntry, Reason } from '../types';

function esc(s: string | number): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function printHtmlInIframe(title: string, bodyHtml: string, pageCss = ''): void {
  const existing = document.getElementById('sisa-print-frame');
  existing?.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'sisa-print-frame';
  iframe.title = title;
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument ?? iframe.contentWindow?.document;
  if (!doc) return;

  doc.open();
  doc.write(`<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>${esc(title)}</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 20px;
    font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    color: #0B2B3C;
    background: #FFFFFF;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  ${pageCss}
</style>
</head>
<body>${bodyHtml}</body>
</html>`);
  doc.close();

  window.setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  }, 220);
}

/** Mencetak struk/etiket QR pengingat warga pada tahap CEGAH. */
export function printCegahReceipt(entry: CegahEntry, product: Product, qrSvgHtml: string, url: string): void {
  const html = `
  <div style="max-width:340px;margin:0 auto;border:1.5px solid #CFE3E6;border-radius:14px;padding:18px;">
    <div style="text-align:center;border-bottom:1px dashed #CFE3E6;padding-bottom:12px;">
      <div style="font-size:18px;font-weight:700;letter-spacing:1px;color:#0B2B3C;">SISA</div>
      <div style="font-size:11px;color:#5B6B6E;">Sistem Inteligensi Sampah Adaptif</div>
      <div style="font-size:12px;font-weight:600;margin-top:6px;">${esc(entry.pharmacyName)}</div>
      <div style="font-size:10px;color:#5B6B6E;">${esc(fmtDateLong(new Date(entry.date)))} · Prototipe simulasi</div>
    </div>

    <div style="text-align:center;padding:14px 0;border-bottom:1px dashed #CFE3E6;">
      <div style="display:inline-block;padding:8px;border:1px solid #CFE3E6;border-radius:10px;">
        ${qrSvgHtml}
      </div>
      <div style="font-family:monospace;font-size:20px;font-weight:700;letter-spacing:2px;margin-top:8px;">${esc(entry.code)}</div>
      <div style="font-size:10px;color:#5B6B6E;word-break:break-all;margin-top:4px;">${esc(url)}</div>
    </div>

    <table style="width:100%;font-size:12px;border-collapse:collapse;margin-top:10px;">
      <tr><td style="color:#5B6B6E;padding:3px 0;">Obat</td><td style="text-align:right;font-weight:600;">${esc(product.name)} (${esc(product.active)})</td></tr>
      <tr><td style="color:#5B6B6E;padding:3px 0;">Kekuatan</td><td style="text-align:right;font-weight:600;">${esc(product.strength)} · ${esc(product.form)}</td></tr>
      <tr><td style="color:#5B6B6E;padding:3px 0;">Diserahkan</td><td style="text-align:right;font-weight:600;">${esc(entry.qtyGiven)} ${esc(product.unit)}</td></tr>
      <tr><td style="color:#5B6B6E;padding:3px 0;">Aturan pakai</td><td style="text-align:right;font-weight:600;">${esc(entry.freq)}×1 sehari (${esc(entry.days)} hari)</td></tr>
    </table>

    <div style="margin-top:12px;background:#E8F5F3;border-radius:10px;padding:10px;font-size:11px;line-height:1.45;">
      <b>Pesan Apoteker (${esc(OWN_PHARMACY.pharmacistShort)}):</b>
      <ul style="margin:5px 0 0 16px;padding:0;">
        <li>Diminum sampai habis meski sudah membaik.</li>
        <li>Jangan disimpan atau diberikan ke orang lain.</li>
        <li>Kembalikan sisa obat ke drop box apotek mitra.</li>
      </ul>
    </div>
    <div style="margin-top:10px;text-align:center;font-size:10px;color:#5B6B6E;">
      Tanpa nama &amp; nomor telepon pasien.
    </div>
  </div>`;

  printHtmlInIframe(`Struk QR ${entry.code}`, html, '@page { size: auto; margin: 10mm; }');
}

export interface DashboardPdfPayload {
  regionLabel: string;
  days: number;
  kpis: {
    packages: number;
    antibiotics: number;
    qr: number;
    weights: { b3High: number; b3General: number; recycle: number; olah: number };
  };
  groups: Array<{ group: string; count: number }>;
  reasons: Array<{ reason: Reason; count: number }>;
  kecamatan: Array<{ kecamatan: string; region: string; count: number }>;
}

/** Mencetak / menyimpan PDF laporan ringkas Dasbor Sinyal Dini Pemantau. */
export function printDashboardPdf(data: DashboardPdfPayload): void {
  const w = data.kpis.weights;
  const totalB3 = w.b3High + w.b3General;

  const groupRows = data.groups.length
    ? data.groups
        .map(
          (g) =>
            `<tr><td style="padding:6px 8px;border-bottom:1px solid #E8F5F3;">${esc(g.group)}</td><td style="padding:6px 8px;border-bottom:1px solid #E8F5F3;text-align:right;font-weight:600;">${esc(g.count)} kemasan</td></tr>`,
        )
        .join('')
    : `<tr><td colspan="2" style="padding:8px;color:#5B6B6E;">Belum ada data golongan antibiotik.</td></tr>`;

  const reasonRows = data.reasons
    .map(
      (r) =>
        `<tr><td style="padding:6px 8px;border-bottom:1px solid #E8F5F3;">${esc(r.reason)}</td><td style="padding:6px 8px;border-bottom:1px solid #E8F5F3;text-align:right;font-weight:600;">${esc(r.count)} laporan</td></tr>`,
    )
    .join('');

  const kecRows = data.kecamatan
    .slice(0, 12)
    .map(
      (k) =>
        `<tr><td style="padding:5px 8px;border-bottom:1px solid #E8F5F3;">${esc(k.kecamatan)} (${esc(k.region)})</td><td style="padding:5px 8px;border-bottom:1px solid #E8F5F3;text-align:right;font-weight:600;">${esc(k.count)}</td></tr>`,
    )
    .join('');

  const html = `
  <div style="max-width:740px;margin:0 auto;">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #16697A;padding-bottom:12px;">
      <div>
        <div style="font-size:20px;font-weight:700;color:#0B2B3C;">SISA · Laporan Ringkas Sinyal Dini</div>
        <div style="font-size:12px;color:#16697A;font-weight:600;">Sistem Inteligensi Sampah Adaptif (Cegah – Pilah – Olah)</div>
      </div>
      <div style="text-align:right;font-size:11px;color:#5B6B6E;">
        <div>Wilayah: <b>${esc(data.regionLabel)}</b></div>
        <div>Rentang: <b>${esc(data.days)} hari terakhir</b></div>
        <div>Dicetak: ${esc(fmtDateLong(new Date()))}</div>
      </div>
    </div>

    <div style="margin-top:12px;background:#FDF5E3;border:1px solid #E0A100;border-radius:8px;padding:9px 12px;font-size:11px;color:#0B2B3C;">
      <b>Catatan Metodologi (Wajib):</b> Sinyal dini, bukan prevalensi · Data simulasi prototipe. Angka berasal dari warga yang mengembalikan obat ke drop box apotek mitra tanpa identitas pribadi, sehingga tidak mewakili tingkat kasus wilayah.
    </div>

    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:14px;">
      <div style="border:1px solid #CFE3E6;border-radius:10px;padding:10px;">
        <div style="font-size:10px;color:#5B6B6E;">Kemasan Dipilah</div>
        <div style="font-size:20px;font-weight:700;margin-top:2px;">${esc(data.kpis.packages)}</div>
      </div>
      <div style="border:1px solid #CFE3E6;border-radius:10px;padding:10px;">
        <div style="font-size:10px;color:#5B6B6E;">Antibiotik Kembali</div>
        <div style="font-size:20px;font-weight:700;margin-top:2px;">${esc(data.kpis.antibiotics)}</div>
      </div>
      <div style="border:1px solid #CFE3E6;border-radius:10px;padding:10px;">
        <div style="font-size:10px;color:#5B6B6E;">Total Berat B3</div>
        <div style="font-size:20px;font-weight:700;margin-top:2px;">${esc(fmtNum(totalB3, 2))} kg</div>
      </div>
      <div style="border:1px solid #CFE3E6;border-radius:10px;padding:10px;">
        <div style="font-size:10px;color:#5B6B6E;">QR CEGAH Terbit</div>
        <div style="font-size:20px;font-weight:700;margin-top:2px;">${esc(data.kpis.qr)}</div>
      </div>
    </div>

    <div style="margin-top:14px;border:1px solid #CFE3E6;border-radius:10px;padding:10px 12px;font-size:12px;">
      <b>Rincian Berat per Jalur Pengelolaan:</b>
      B3 Risiko Tinggi: <b>${esc(fmtNum(w.b3High, 2))} kg</b> ·
      B3 Obat Umum: <b>${esc(fmtNum(w.b3General, 2))} kg</b> ·
      Daur Ulang Kemasan Sekunder: <b>${esc(fmtNum(w.recycle, 2))} kg</b> ·
      Blister Kosong (OLAH): <b>${esc(fmtNum(w.olah, 2))} kg</b>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:14px;">
      <div style="border:1px solid #CFE3E6;border-radius:10px;padding:10px;">
        <div style="font-size:13px;font-weight:700;margin-bottom:6px;">Golongan Antibiotik Tersisa</div>
        <table style="width:100%;font-size:11px;border-collapse:collapse;">${groupRows}</table>
      </div>
      <div style="border:1px solid #CFE3E6;border-radius:10px;padding:10px;">
        <div style="font-size:13px;font-weight:700;margin-bottom:6px;">Alasan Obat Tidak Dihabiskan</div>
        <table style="width:100%;font-size:11px;border-collapse:collapse;">${reasonRows}</table>
      </div>
    </div>

    <div style="margin-top:14px;border:1px solid #CFE3E6;border-radius:10px;padding:10px;">
      <div style="font-size:13px;font-weight:700;margin-bottom:6px;">Sebaran Jumlah Laporan per Kecamatan</div>
      <table style="width:100%;font-size:11px;border-collapse:collapse;">
        <thead>
          <tr style="background:#E8F5F3;text-align:left;">
            <th style="padding:5px 8px;">Kecamatan</th>
            <th style="padding:5px 8px;text-align:right;">Jumlah Laporan</th>
          </tr>
        </thead>
        <tbody>${kecRows}</tbody>
      </table>
    </div>
  </div>`;

  printHtmlInIframe(
    `Laporan SISA - ${data.regionLabel} (${data.days} Hari)`,
    html,
    '@page { size: A4; margin: 12mm; }',
  );
}

export interface MesoDraftData {
  drugName: string;
  active: string;
  strength: string;
  form: string;
  atc: string;
  batch: string;
  expiry: string;
  qtyReceived: string;
  qtyLeft: string;
  ageGroup: string;
  gender: string;
  symptoms: string;
  onset: string;
  outcome: string;
  seriousness: string;
  notes: string;
}

/** Mencetak / menyimpan PDF draf formulir Monitoring Efek Samping Obat (MESO) anonim. */
export function printMesoDraft(d: MesoDraftData): void {
  const html = `
  <div style="max-width:700px;margin:0 auto;border:2px solid #E0A100;border-radius:12px;overflow:hidden;">
    <div style="background:#FDF5E3;border-bottom:2px solid #E0A100;padding:14px 18px;display:flex;justify-content:space-between;align-items:center;">
      <div>
        <div style="font-size:17px;font-weight:700;color:#0B2B3C;">DRAF FORMULIR MESO (FARMAKOVIGILANS)</div>
        <div style="font-size:11px;color:#5B6B6E;">Disiapkan dari SISA (Sistem Inteligensi Sampah Adaptif) · Untuk ditinjau Apoteker sebelum pelaporan resmi e-MESO BPOM</div>
      </div>
      <div style="font-size:11px;font-weight:700;background:#FFFFFF;border:1px solid #E0A100;padding:4px 8px;border-radius:6px;">DRAF APOTEKER</div>
    </div>

    <div style="padding:16px 18px;font-size:12px;">
      <div style="font-weight:700;color:#16697A;margin-bottom:6px;">1. PROFIL PASIEN (ANONIM · TANPA NAMA/TELEPON)</div>
      <table style="width:100%;border-collapse:collapse;margin-bottom:14px;">
        <tr>
          <td style="padding:5px 0;color:#5B6B6E;width:40%;">Kelompok Usia</td>
          <td style="padding:5px 0;font-weight:600;">${esc(d.ageGroup)}</td>
        </tr>
        <tr>
          <td style="padding:5px 0;color:#5B6B6E;">Jenis Kelamin</td>
          <td style="padding:5px 0;font-weight:600;">${esc(d.gender)}</td>
        </tr>
      </table>

      <div style="font-weight:700;color:#16697A;margin-bottom:6px;">2. OBAT YANG DICURIGAI (TERISI DARI PILAH SISA)</div>
      <table style="width:100%;border-collapse:collapse;margin-bottom:14px;">
        <tr><td style="padding:4px 0;color:#5B6B6E;width:40%;">Nama Produk / Zat Aktif</td><td style="padding:4px 0;font-weight:600;">${esc(d.drugName)} (${esc(d.active)})</td></tr>
        <tr><td style="padding:4px 0;color:#5B6B6E;">Kekuatan &amp; Sediaan</td><td style="padding:4px 0;font-weight:600;">${esc(d.strength)} · ${esc(d.form)} (ATC: ${esc(d.atc)})</td></tr>
        <tr><td style="padding:4px 0;color:#5B6B6E;">Nomor Bets / Kedaluwarsa</td><td style="padding:4px 0;font-weight:600;">${esc(d.batch)} · EXP ${esc(d.expiry)}</td></tr>
        <tr><td style="padding:4px 0;color:#5B6B6E;">Jumlah Diterima / Sisa Dikembalikan</td><td style="padding:4px 0;font-weight:600;">Diterima: ${esc(d.qtyReceived)} · Sisa: ${esc(d.qtyLeft)}</td></tr>
      </table>

      <div style="font-weight:700;color:#16697A;margin-bottom:6px;">3. KEJADIAN EFEK SAMPING OBAT (KTD / ESO)</div>
      <table style="width:100%;border-collapse:collapse;margin-bottom:14px;">
        <tr><td style="padding:4px 0;color:#5B6B6E;width:40%;">Manifestasi / Keluhan</td><td style="padding:4px 0;font-weight:600;">${esc(d.symptoms || '—')}</td></tr>
        <tr><td style="padding:4px 0;color:#5B6B6E;">Waktu Muncul (Onset)</td><td style="padding:4px 0;font-weight:600;">${esc(d.onset)}</td></tr>
        <tr><td style="padding:4px 0;color:#5B6B6E;">Kesudahan (Outcome)</td><td style="padding:4px 0;font-weight:600;">${esc(d.outcome)}</td></tr>
        <tr><td style="padding:4px 0;color:#5B6B6E;">Kriteria Keseriusan</td><td style="padding:4px 0;font-weight:600;">${esc(d.seriousness)}</td></tr>
        <tr><td style="padding:4px 0;color:#5B6B6E;">Catatan Tambahan Apoteker</td><td style="padding:4px 0;">${esc(d.notes || '—')}</td></tr>
      </table>

      <div style="border-top:1px dashed #CFE3E6;padding-top:10px;display:flex;justify-content:space-between;font-size:11px;color:#5B6B6E;">
        <div>Pelapor: <b>${esc(OWN_PHARMACY.pharmacist)}</b> (${esc(OWN_PHARMACY.name)}, ${esc(OWN_PHARMACY.city)})</div>
        <div>Tanggal Draf: ${esc(fmtDateLong(new Date()))}</div>
      </div>
    </div>
  </div>`;

  printHtmlInIframe('Draf MESO SISA', html, '@page { size: A4; margin: 14mm; }');
}
