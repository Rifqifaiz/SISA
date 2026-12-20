import { B3_COST_PER_KG, getReconcileStatus } from '../data/seedData';
import type { PbfContractTier, SealedBag } from '../types';
import { fmtDateLong, fmtDateShort, fmtKg, fmtNum, fmtRupiah } from './format';

function esc(value: string | number): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function openPrintIframe(title: string, bodyHtml: string): void {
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
  @page { size: A4; margin: 12mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    color: #0B2B3C;
    background: #FFFFFF;
    font-size: 11px;
    line-height: 1.45;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  h1, h2, h3 { font-family: 'Poppins', -apple-system, sans-serif; margin: 0; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border-bottom: 1px solid #D4E3E7; padding: 6px 7px; text-align: left; }
  th { background: #E7F4F4; font-weight: 600; color: #0B2B3C; font-size: 10px; }
  .badge { display: inline-block; border-radius: 999px; padding: 2px 7px; font-size: 10px; font-weight: 600; }
  .badge-ok { background: #E9F6EE; color: #3D9A5B; }
  .badge-warn { background: #FDF4E3; color: #C98A1B; }
  .badge-wait { background: #E7F4F4; color: #16697A; }
</style>
</head>
<body>${bodyHtml}</body>
</html>`);
  doc.close();

  window.setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  }, 240);
}

export interface MaturitasPdfPayload {
  pbfHeader: string;
  tier: PbfContractTier;
  bags: SealedBag[];
  kgA: number;
  kgB: number;
  kgC: number;
  totalKg: number;
  savingsRp: number;
  matchRatePct: number;
}

/** Menghasilkan Laporan Triwulan Program Maturitas BPOM siap cetak / simpan sebagai PDF di sisi klien. */
export function downloadMaturitasPdf(data: MaturitasPdfPayload): void {
  const quotaTotalKg = data.tier.pointsCount * data.tier.annualQuotaPerPointKg;
  const quotaUsedPct = Math.min(100, Math.round((data.totalKg / quotaTotalKg) * 100));

  const rowsHtml = data.bags
    .map((bag) => {
      const status = getReconcileStatus(bag);
      const statusLabel = status === 'cocok' ? 'Cocok' : status === 'selisih' ? 'Selisih' : 'Menunggu';
      const badgeClass = status === 'cocok' ? 'badge-ok' : status === 'selisih' ? 'badge-warn' : 'badge-wait';
      return `<tr>
        <td style="font-family:monospace;font-weight:600;">${esc(bag.sealNumber)}</td>
        <td>${esc(bag.pointName)} (${esc(bag.pointCode)})</td>
        <td>Komp. ${esc(bag.compartment)}</td>
        <td>${esc(fmtDateShort(bag.sealedAt))}</td>
        <td style="text-align:right;">${esc(fmtKg(bag.locationWeightKg, 1))}</td>
        <td style="text-align:right;">${bag.reweighKg !== null ? esc(fmtKg(bag.reweighKg, 1)) : '—'}</td>
        <td><span class="badge ${badgeClass}">${statusLabel}</span></td>
        <td style="font-family:monospace;font-size:10px;">${esc(bag.destructionCertNo ?? 'Menunggu BAP')}</td>
      </tr>`;
    })
    .join('');

  const html = `
    <div style="border-bottom:2.5px solid #16697A;padding-bottom:10px;display:flex;justify-content:space-between;align-items:flex-start;">
      <div>
        <div style="font-size:10px;font-weight:700;letter-spacing:0.8px;color:#16697A;">SISA · PAKET ABSO TERKELOLA</div>
        <h1 style="font-size:18px;margin-top:2px;">Laporan Triwulan Program Maturitas PBF</h1>
        <div style="font-size:11px;color:#4D616B;margin-top:2px;">${esc(data.pbfHeader)} · ${esc(data.tier.name)}</div>
      </div>
      <div style="text-align:right;font-size:10px;color:#4D616B;">
        <div style="font-weight:700;color:#C98A1B;background:#FDF4E3;padding:3px 8px;border-radius:6px;display:inline-block;">DATA SIMULASI · PROTOTIPE</div>
        <div style="margin-top:4px;">Periode kontrak: ${esc(data.tier.periodLabel)}</div>
        <div>Dicetak: ${esc(fmtDateLong(new Date()))}</div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:12px;">
      <div style="border:1px solid #D4E3E7;border-radius:10px;padding:9px;">
        <div style="font-size:10px;color:#4D616B;">Titik Aktif</div>
        <div style="font-size:18px;font-weight:700;">${esc(data.tier.pointsCount)} titik</div>
        <div style="font-size:9.5px;color:#4D616B;">${esc(data.tier.pharmacyCount)} apotek + ${esc(data.tier.campusCount)} kampus</div>
      </div>
      <div style="border:1px solid #D4E3E7;border-radius:10px;padding:9px;">
        <div style="font-size:10px;color:#4D616B;">Total Terpilah Triwulan</div>
        <div style="font-size:18px;font-weight:700;">${esc(fmtKg(data.totalKg, 1))}</div>
        <div style="font-size:9.5px;color:#4D616B;">Kuota tahunan ${esc(quotaUsedPct)}% dari ${esc(quotaTotalKg)} kg</div>
      </div>
      <div style="border:1px solid #D4E3E7;border-radius:10px;padding:9px;">
        <div style="font-size:10px;color:#4D616B;">Penghematan B3 (Komp. C)</div>
        <div style="font-size:18px;font-weight:700;color:#3D9A5B;">${esc(fmtRupiah(data.savingsRp))}</div>
        <div style="font-size:9.5px;color:#4D616B;">${esc(fmtKg(data.kgC, 1))} × ${esc(fmtRupiah(B3_COST_PER_KG))}/kg</div>
      </div>
      <div style="border:1px solid #D4E3E7;border-radius:10px;padding:9px;">
        <div style="font-size:10px;color:#4D616B;">Rekonsiliasi Berat</div>
        <div style="font-size:18px;font-weight:700;color:#16697A;">${esc(data.matchRatePct)}% Cocok</div>
        <div style="font-size:9.5px;color:#4D616B;">Toleransi timbang ulang ±0,1 kg</div>
      </div>
    </div>

    <div style="margin-top:12px;border:1px solid #D4E3E7;border-radius:10px;padding:10px;background:#F4F8F9;">
      <h2 style="font-size:12px;margin-bottom:6px;">Ringkasan Berat Terpilah per Kompartemen</h2>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
        <div style="background:#FFFFFF;border-left:4px solid #C2544B;padding:7px 9px;border-radius:6px;">
          <div style="font-size:10px;color:#4D616B;">Kompartemen A (Antibiotik, hormon, sitotoksik)</div>
          <div style="font-size:15px;font-weight:700;color:#C2544B;">${esc(fmtKg(data.kgA, 1))}</div>
          <div style="font-size:9.5px;color:#4D616B;">Jalur: Pengelola B3 berizin (B3 khusus)</div>
        </div>
        <div style="background:#FFFFFF;border-left:4px solid #16697A;padding:7px 9px;border-radius:6px;">
          <div style="font-size:10px;color:#4D616B;">Kompartemen B (Obat lain)</div>
          <div style="font-size:15px;font-weight:700;color:#16697A;">${esc(fmtKg(data.kgB, 1))}</div>
          <div style="font-size:9.5px;color:#4D616B;">Jalur: Pengelola B3 berizin (B3 umum)</div>
        </div>
        <div style="background:#FFFFFF;border-left:4px solid #3D9A5B;padding:7px 9px;border-radius:6px;">
          <div style="font-size:10px;color:#4D616B;">Kompartemen C (Dus &amp; brosur sekunder)</div>
          <div style="font-size:15px;font-weight:700;color:#3D9A5B;">${esc(fmtKg(data.kgC, 1))}</div>
          <div style="font-size:9.5px;color:#4D616B;">Jalur: Pendaur ulang kertas mitra</div>
        </div>
      </div>
    </div>

    <div style="margin-top:12px;">
      <h2 style="font-size:12px;margin-bottom:6px;">Jejak Rantai Serah Terima (Chain of Custody per Nomor Segel)</h2>
      <table>
        <thead>
          <tr>
            <th>Nomor Segel</th>
            <th>Lokasi</th>
            <th>Komp.</th>
            <th>Tanggal Segel</th>
            <th style="text-align:right;">Berat Lokasi</th>
            <th style="text-align:right;">Timbang Ulang</th>
            <th>Status</th>
            <th>No. Berita Acara</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>

    <div style="margin-top:14px;padding:9px 11px;border-radius:8px;background:#FDF4E3;border:1px solid #C98A1B;font-size:10px;">
      <b>Catatan Audit &amp; Kepatuhan:</b> Seluruh kantong A dan B diangkut serta dimusnahkan langsung oleh pengelola limbah B3 berizin (kontrak langsung antara pemegang limbah dan pengelola B3 sesuai arahan KLH/BPLH). SISA berperan sebagai operator digital dan koordinator rute. Dokumen ini berisi <b>Data simulasi</b> untuk evaluasi prototipe Catalyst 2027.
    </div>
  `;

  openPrintIframe('Laporan Triwulan Program Maturitas PBF - SISA', html);
}

/** Mencetak pratinjau Berita Acara Pemusnahan / Daur Ulang untuk satu segel. */
export function printBagDestructionCertificate(bag: SealedBag): void {
  const status = getReconcileStatus(bag);
  const isB3 = bag.compartment !== 'C';
  const docTitle = isB3
    ? 'BERITA ACARA PEMUSNAHAN LIMBAH B3 OBAT SISA'
    : 'BERITA ACARA SERAH TERIMA DAUR ULANG KEMASAN SEKUNDER';
  const diff = bag.reweighKg !== null ? Math.abs(bag.locationWeightKg - bag.reweighKg) : 0;

  const html = `
    <div style="border:1.5px solid #0B2B3C;border-radius:12px;padding:18px;max-width:660px;margin:0 auto;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #16697A;padding-bottom:10px;">
        <div>
          <div style="font-size:10px;font-weight:700;color:#16697A;">SISA · CHAIN OF CUSTODY · DATA SIMULASI</div>
          <h1 style="font-size:16px;margin-top:3px;">${docTitle}</h1>
          <div style="font-size:11px;color:#4D616B;">Nomor Dokumen: <b>${esc(bag.destructionCertNo ?? `BAP-${bag.sealNumber.replace('#', '')}`)}</b></div>
        </div>
        <span class="badge ${status === 'cocok' ? 'badge-ok' : status === 'selisih' ? 'badge-warn' : 'badge-wait'}">
          ${status === 'cocok' ? 'COCOK (±0,1 kg)' : status === 'selisih' ? 'SELISIH BERAT' : 'MENUNGGU TIMBANG ULANG'}
        </span>
      </div>

      <table style="margin-top:12px;">
        <tr><th style="width:36%;">Nomor Segel Kantong</th><td style="font-family:monospace;font-weight:700;">${esc(bag.sealNumber)}</td></tr>
        <tr><th>Titik Asal Dropbox</th><td>${esc(bag.pointName)} (${esc(bag.pointCode)}, Kec. ${esc(bag.kecamatan)})</td></tr>
        <tr><th>Kompartemen</th><td>Kompartemen ${esc(bag.compartment)} — ${bag.compartment === 'A' ? 'Antibiotik, hormon, sitotoksik (B3 Khusus)' : bag.compartment === 'B' ? 'Obat lain (B3 Umum)' : 'Dus dan brosur (Daur ulang kertas)'}</td></tr>
        <tr><th>Tanggal Segel di Lokasi</th><td>${esc(fmtDateShort(bag.sealedAt))} (durasi proses ${esc(bag.durationSeconds)} detik)</td></tr>
        <tr><th>Berat di Lokasi (Timbangan Gantung)</th><td><b>${esc(fmtKg(bag.locationWeightKg, 1))}</b></td></tr>
        <tr><th>Berat Timbang Ulang Pengelola</th><td><b>${bag.reweighKg !== null ? esc(fmtKg(bag.reweighKg, 1)) : 'Belum tercatat'}</b> ${bag.reweighKg !== null ? `(selisih ${esc(fmtNum(diff, 2))} kg)` : ''}</td></tr>
        <tr><th>Pengelola Berizin / Mitra</th><td>${esc(bag.handlerName)}</td></tr>
        <tr><th>Kode Manifest Rute</th><td style="font-family:monospace;">${esc(bag.manifestCode ?? 'MNF-2027-Q1-04')}</td></tr>
      </table>

      <div style="margin-top:14px;display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:10.5px;">
        <div style="border:1px dashed #D4E3E7;border-radius:8px;padding:10px;">
          <div style="color:#4D616B;">Petugas Lokasi Tuan Rumah</div>
          <div style="font-weight:700;margin-top:24px;">TTK / Apoteker ${esc(bag.pointName)}</div>
          <div style="color:#4D616B;">Tanda tangan digital tercatat di Platform SISA</div>
        </div>
        <div style="border:1px dashed #D4E3E7;border-radius:8px;padding:10px;">
          <div style="color:#4D616B;">Pengelola Limbah / Mitra Penerima</div>
          <div style="font-weight:700;margin-top:24px;">${esc(bag.handlerName)}</div>
          <div style="color:#4D616B;">Verifikasi timbang ulang &amp; pemusnahan sah</div>
        </div>
      </div>

      <div style="margin-top:12px;font-size:10px;color:#4D616B;text-align:center;">
        Dokumen pratinjau prototipe · Data simulasi · Rifqi Faiz &amp; Tim SISA Catalyst 2027
      </div>
    </div>
  `;

  openPrintIframe(`Berita Acara ${bag.sealNumber}`, html);
}

/** Mengekspor data ESG & Chain of Custody ke berkas CSV siap buka di Microsoft Excel. */
export function downloadEsgCsv(data: MaturitasPdfPayload): void {
  const csvEsc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const lines: string[] = [
    ['SISA - Ekspor Data ESG & Chain of Custody ABSO Terkelola (Data Simulasi)'].map(csvEsc).join(','),
    ['Klien PBF', data.pbfHeader, 'Paket', data.tier.name, 'Periode', data.tier.periodLabel].map(csvEsc).join(','),
    ['Titik Aktif', `${data.tier.pointsCount} (${data.tier.pharmacyCount} apotek + ${data.tier.campusCount} kampus)`, 'Total Triwulan (kg)', data.totalKg.toFixed(1), 'Penghematan B3 Kemasan Sekunder (Rp)', Math.round(data.savingsRp)].map(csvEsc).join(','),
    ['Kompartemen A (kg)', data.kgA.toFixed(1), 'Kompartemen B (kg)', data.kgB.toFixed(1), 'Kompartemen C (kg)', data.kgC.toFixed(1)].map(csvEsc).join(','),
    '',
    ['Nomor Segel', 'Kode Titik', 'Lokasi', 'Kecamatan', 'Kompartemen', 'Tanggal Segel', 'Berat Lokasi (kg)', 'Timbang Ulang (kg)', 'Status Rekonsiliasi', 'Pengelola', 'No. Manifest', 'No. Berita Acara'].map(csvEsc).join(','),
  ];

  for (const bag of data.bags) {
    const status = getReconcileStatus(bag);
    const statusLabel = status === 'cocok' ? 'Cocok' : status === 'selisih' ? 'Selisih' : 'Menunggu';
    lines.push(
      [
        bag.sealNumber,
        bag.pointCode,
        bag.pointName,
        bag.kecamatan,
        bag.compartment,
        fmtDateShort(bag.sealedAt),
        bag.locationWeightKg.toFixed(1),
        bag.reweighKg !== null ? bag.reweighKg.toFixed(1) : '',
        statusLabel,
        bag.handlerName,
        bag.manifestCode ?? '',
        bag.destructionCertNo ?? '',
      ]
        .map(csvEsc)
        .join(','),
    );
  }

  // UTF-8 BOM agar Excel langsung membaca karakter Indonesia & pemisah dengan benar.
  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sisa-esg-pbf-depok-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
