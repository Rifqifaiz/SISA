import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { AppHeader, Screen, SectionTitle } from '../../components/Screen';
import { Button } from '../../components/Button';
import { RiskBadge } from '../../components/RiskBadge';
import { Sheet } from '../../components/Sheet';
import { Logo } from '../../components/Logo';
import { ATC_RULES, CONTAINERS, PACKAGING_RULES, RULES_NOTE } from '../../data/rules';
import { useSisa } from '../../store/SisaContext';

const LIMITS: [string, string][] = [
  ['Formulir, klasifikasi risiko, dasbor', 'Prototipe berfungsi (data simulasi)'],
  ['Pembacaan foto & prediksi kemasan', 'OCR & analisis visual di browser (akurasi belum diuji)'],
  ['Penghitungan tablet otomatis dari foto', 'Pengembangan lanjutan'],
  ['Integrasi barcode 2D BPOM / basis data resmi', 'Usulan pengembangan'],
  ['Laporan efek samping (farmakovigilans)', 'Prototipe draf MESO anonim (ditinjau apoteker)'],
  ['Poin SISA (apresiasi warga & bank sampah)', 'Prototipe berfungsi (token QR anonim & voucher mitra)'],
];

const TEAM: [string, string][] = [
  ['Mohammad Rifqi Faiz', 'Farmasi UI'],
  ['Kelvin Ricardo', 'Farmasi UI'],
  ['Azahra Arifiani', 'FEB UI'],
];

/** Diagram siklus CEGAH → PILAH → OLAH → data kembali ke CEGAH. */
function CycleDiagram() {
  const node = (x: number, y: number, title: string, sub: string, fill: string, text: string) => (
    <g>
      <circle cx={x} cy={y} r="40" fill={fill} />
      <text x={x} y={y - 2} textAnchor="middle" fontSize="13" fontWeight="700" fill={text} fontFamily="Poppins, sans-serif">
        {title}
      </text>
      <text x={x} y={y + 13} textAnchor="middle" fontSize="8.5" fill={text} fontFamily="Poppins, sans-serif">
        {sub}
      </text>
    </g>
  );
  return (
    <svg viewBox="0 0 320 270" className="w-full" role="img" aria-label="Siklus Cegah, Pilah, Olah dengan data kembali ke Cegah">
      <defs>
        <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="#16697A" />
        </marker>
        <marker id="arr2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="#2E8F95" />
        </marker>
      </defs>
      {/* panah antar-pilar */}
      <path d="M196 62 Q252 70 262 140" fill="none" stroke="#16697A" strokeWidth="2.5" markerEnd="url(#arr)" />
      <path d="M232 206 Q160 252 88 206" fill="none" stroke="#16697A" strokeWidth="2.5" markerEnd="url(#arr)" />
      {/* data kembali ke CEGAH */}
      <path d="M58 140 Q66 72 124 62" fill="none" stroke="#2E8F95" strokeWidth="2.5" strokeDasharray="5 4" markerEnd="url(#arr2)" />
      {node(160, 50, 'CEGAH', 'penyerahan', '#0B2B3C', '#FFFFFF')}
      {node(262, 184, 'PILAH', 'drop box', '#16697A', '#FFFFFF')}
      {node(58, 184, 'OLAH', 'blister', '#5FD3BC', '#0B2B3C')}
      <rect x="104" y="118" width="112" height="40" rx="12" fill="#E8F5F3" stroke="#CFE3E6" />
      <text x="160" y="135" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#0B2B3C" fontFamily="Poppins, sans-serif">
        Dasbor sinyal dini
      </text>
      <text x="160" y="149" textAnchor="middle" fontSize="8" fill="#5B6B6E" fontFamily="Poppins, sans-serif">
        data CEGAH + PILAH
      </text>
      <text x="40" y="100" textAnchor="middle" fontSize="8.5" fill="#2E8F95" fontWeight="600" fontFamily="Poppins, sans-serif">
        data
      </text>
      <text x="40" y="111" textAnchor="middle" fontSize="8.5" fill="#2E8F95" fontWeight="600" fontFamily="Poppins, sans-serif">
        kembali
      </text>
    </svg>
  );
}

export default function About() {
  const { reset, showToast } = useSisa();
  const nav = useNavigate();
  const [confirm, setConfirm] = useState(false);

  return (
    <Screen
      header={<AppHeader title="Tentang SISA" back="/peran" />}
      overlay={
        confirm && (
          <Sheet title="Reset data demo?" onClose={() => setConfirm(false)}>
            <p className="text-body text-ink-2">
              Semua entri yang dibuat selama demo akan dihapus. Data simulasi awal tetap ada.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <Button variant="secondary" onClick={() => setConfirm(false)}>
                Batal
              </Button>
              <Button
                onClick={() => {
                  reset();
                  setConfirm(false);
                  showToast('Data demo dikembalikan');
                  nav('/peran');
                }}
              >
                Reset
              </Button>
            </div>
          </Sheet>
        )
      }
    >
      <div className="space-y-4 px-5 py-5">
        <section className="rounded-card bg-sisa-grad p-5 text-white shadow-card">
          <div className="flex items-center gap-3">
            <Logo size={44} variant="glass" />
            <div>
              <p className="text-h2 font-bold tracking-[1px]">SISA</p>
              <p className="text-small text-white/80">Sistem Inteligensi Sampah Adaptif</p>
            </div>
          </div>
          <p className="mt-4 text-body">
            Mencegah, memilah, dan mengolah obat sisa rumah tangga, terutama antibiotik, dalam satu siklus data.
          </p>
        </section>

        <section className="card p-4">
          <SectionTitle>Siklus Cegah – Pilah – Olah</SectionTitle>
          <CycleDiagram />
          <ul className="mt-2 space-y-2 text-small text-ink-2">
            <li>
              <b className="text-deep">CEGAH</b> · Saat antibiotik diserahkan, apoteker mencatat jumlah, memberi konseling, dan QR
              pengingat.
            </li>
            <li>
              <b className="text-deep">PILAH</b> · Obat sisa di drop box apotek mitra dibaca dari foto, dikonfirmasi apoteker, lalu
              dipilah menurut risiko.
            </li>
            <li>
              <b className="text-deep">OLAH</b> · Blister kosong rumah tangga ke mitra pengolah berizin: foil aluminium menjadi tawas
              (koagulan), PVC ke pendaur ulang.
            </li>
            <li>
              <b className="text-deep">Data</b> · CEGAH dan PILAH masuk ke satu dasbor sinyal dini untuk memperbaiki pencegahan.
            </li>
          </ul>
          <p className="mt-3 rounded-input bg-tint p-3 text-small text-ink-2">
            Melengkapi program take-back BPOM “Ayo Buang Sampah Obat” (ABSO, sejak 2019) dengan pencegahan di hulu, pemilahan
            berbasis risiko, dan pemanfaatan data yang berkelanjutan.
          </p>
        </section>

        <section className="card p-4">
          <SectionTitle>Cara klasifikasi risiko</SectionTitle>
          <p className="text-small text-ink-2">Tabel aturan berdasarkan prefiks kode ATC, bukan AI.</p>
          <div className="mt-3 divide-y divide-line overflow-hidden rounded-input border border-line">
            {ATC_RULES.map((r) => (
              <div key={r.risk} className="space-y-1.5 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[13px] font-semibold text-deep">{r.prefixes.join(' · ')}</span>
                  <RiskBadge risk={r.risk} />
                </div>
                <p className="text-small text-ink-2">
                  {r.category} → {CONTAINERS[r.container].title}
                </p>
              </div>
            ))}
            {PACKAGING_RULES.map((r) => (
              <div key={r.item} className="flex items-center justify-between gap-3 p-3 text-small">
                <span className="text-ink">{r.item}</span>
                <span className="shrink-0 font-medium text-mid">{r.route}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-small text-ink-2">{RULES_NOTE}</p>
        </section>

        <section className="card p-4">
          <SectionTitle>Batasan prototipe</SectionTitle>
          <div className="divide-y divide-line overflow-hidden rounded-input border border-line">
            <div className="grid grid-cols-[1fr_1fr] gap-3 bg-tint px-3 py-2 text-label text-ink-2">
              <span>Komponen</span>
              <span>Status</span>
            </div>
            {LIMITS.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[1fr_1fr] gap-3 px-3 py-2.5 text-small">
                <span className="text-ink">{k}</span>
                <span className="text-ink-2">{v}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-4">
          <SectionTitle>Tim</SectionTitle>
          <ul className="space-y-2">
            {TEAM.map(([n, a]) => (
              <li key={n} className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-tint-2 text-small font-semibold text-mid">
                  {n
                    .split(' ')
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join('')}
                </span>
                <span>
                  <span className="block text-body font-medium text-ink">{n}</span>
                  <span className="block text-small text-ink-2">{a}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-small text-ink-2">
            Lomba Gagasan Inovasi EcoFest FMIPA UI 2026 · “Dari Limbah Jadi Solusi”.
          </p>
        </section>

        <Button variant="secondary" block icon={<RotateCcw size={18} />} onClick={() => setConfirm(true)}>
          Reset data demo
        </Button>
      </div>
    </Screen>
  );
}
