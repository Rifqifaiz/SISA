import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Leaf,
  LogOut,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { DemoBanner } from '../../components/DemoBanner';
import { Logo } from '../../components/Logo';
import { RoleSwitch } from '../../components/Screen';
import { Button } from '../../components/Button';
import { ModalDialog } from '../../components/ModalDialog';
import PbfLoginGate from './PbfLoginGate';
import {
  B3_COST_PER_KG,
  PBF_BRANCH_COMPARISON,
  PBF_CONTRACT_TIERS,
  getReconcileStatus,
} from '../../data/seedData';
import {
  downloadEsgCsv,
  downloadMaturitasPdf,
  printBagDestructionCertificate,
} from '../../lib/exports';
import { COMPARTMENTS, type SealedBag } from '../../types';
import { cx, fmtDateShort, fmtKg, fmtNum, fmtRupiah } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';

const PBF_HEADER_TITLE = 'Portal PBF · PBF Mitra Cabang Depok · Paket Cabang';

export default function PortalPbf() {
  const {
    pbfSession,
    logoutPbf,
    sealedBags,
    compartmentKg,
    secondarySavingsRp,
    reconcileStats,
    resetDemo,
    showToast,
  } = useSisa();

  const [selectedTierId, setSelectedTierId] = useState<'pilot' | 'cabang' | 'regional'>('cabang');
  const [statusFilter, setStatusFilter] = useState<'semua' | 'cocok' | 'selisih' | 'menunggu'>('semua');
  const [searchSeal, setSearchSeal] = useState('');
  const [previewBag, setPreviewBag] = useState<SealedBag | null>(null);

  const tier = PBF_CONTRACT_TIERS.find((t) => t.id === selectedTierId) ?? PBF_CONTRACT_TIERS[1];
  const annualQuotaKg = tier.pointsCount * tier.annualQuotaPerPointKg;
  const quotaPct = Math.min(100, Math.round((compartmentKg.total / annualQuotaKg) * 100));

  const barData = useMemo(
    () => [
      {
        name: 'Komp. A',
        label: 'Antibiotik, hormon, sitotoksik',
        kg: compartmentKg.A,
        color: '#C2544B',
      },
      {
        name: 'Komp. B',
        label: 'Obat lain',
        kg: compartmentKg.B,
        color: '#16697A',
      },
      {
        name: 'Komp. C',
        label: 'Dus & brosur (daur ulang)',
        kg: compartmentKg.C,
        color: '#3D9A5B',
      },
    ],
    [compartmentKg],
  );

  const filteredBags = useMemo(() => {
    const q = searchSeal.trim().toLowerCase();
    return sealedBags.filter((bag) => {
      const st = getReconcileStatus(bag);
      if (statusFilter !== 'semua' && st !== statusFilter) return false;
      if (!q) return true;
      return (
        bag.sealNumber.toLowerCase().includes(q) ||
        bag.pointName.toLowerCase().includes(q) ||
        bag.pointCode.toLowerCase().includes(q)
      );
    });
  }, [sealedBags, statusFilter, searchSeal]);

  const exportPayload = {
    pbfHeader: PBF_HEADER_TITLE,
    tier,
    bags: sealedBags,
    kgA: compartmentKg.A,
    kgB: compartmentKg.B,
    kgC: compartmentKg.C,
    totalKg: compartmentKg.total,
    savingsRp: secondarySavingsRp,
    matchRatePct: reconcileStats.matchRatePct,
  };

  const branchesLive = useMemo(
    () =>
      PBF_BRANCH_COMPARISON.map((b, idx) =>
        idx === 0
          ? {
              ...b,
              packageName: tier.name.split(' (')[0],
              activePoints: tier.pointsCount,
              quarterlyKg: compartmentKg.total,
              matchRatePct: reconcileStats.matchRatePct,
            }
          : b,
      ),
    [compartmentKg.total, reconcileStats.matchRatePct, tier.name, tier.pointsCount],
  );

  if (!pbfSession) {
    return <PbfLoginGate />;
  }

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <DemoBanner wide />

      {/* Header Portal PBF */}
      <header className="sticky top-0 z-30 border-b border-deep/15 bg-deep text-white shadow-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Logo size={40} variant="glass" />
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.8px] text-light">
                Paket ABSO Terkelola · {pbfSession.apjName} ({pbfSession.contractCode})
              </p>
              <h1 className="truncate font-heading text-[16px] font-bold leading-snug sm:text-[19px]">
                {PBF_HEADER_TITLE}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/konsol"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 text-[12px] font-semibold text-white transition hover:bg-white/20"
            >
              <ShieldCheck size={15} className="text-light" aria-hidden="true" />
              Konsol Operator
            </Link>
            <button
              type="button"
              onClick={() => {
                logoutPbf();
                showToast('Keluar dari sesi Portal PBF');
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 text-[12px] font-semibold text-white transition hover:bg-white/20"
            >
              <LogOut size={15} aria-hidden="true" />
              Keluar
            </button>
            <RoleSwitch tone="glass" label="Ganti peran" />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-5 sm:px-6">
        {/* Bar Ringkasan Kontrak + Tombol Ekspor 1-Klik */}
        <section className="card overflow-hidden">
          <div className="bg-gradient-to-r from-deep via-mid to-mid-2 p-4 text-white sm:p-5">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-light">
                    <CheckCircle2 size={12} aria-hidden="true" />
                    Kontrak Aktif · Siap Audit Program Maturitas BPOM
                  </span>
                  <span className="rounded-full bg-deep/50 px-2.5 py-0.5 text-[11px] text-white/90">
                    {tier.periodLabel}
                  </span>
                </div>
                <h2 className="font-heading text-[18px] font-bold sm:text-[22px]">
                  Ringkasan Kontrak &amp; Bukti ABSO Triwulan
                </h2>
                <p className="text-[12px] text-white/85">
                  {tier.priceLabel} · {tier.activationLabel}
                </p>
              </div>

              {/* Tombol 1-Klik PDF & CSV — kontras tinggi tanpa bentrok kelas CSS */}
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  variant="white"
                  icon={<FileText size={16} className="text-mid" />}
                  onClick={() => {
                    downloadMaturitasPdf(exportPayload);
                    showToast('Menyiapkan Laporan Triwulan Program Maturitas (PDF)…');
                  }}
                >
                  Unduh Laporan Triwulan Program Maturitas (PDF)
                </Button>
                <Button
                  variant="glass"
                  icon={<FileSpreadsheet size={16} className="text-light" />}
                  onClick={() => {
                    downloadEsgCsv(exportPayload);
                    showToast('Data ESG (CSV/Excel) berhasil diunduh');
                  }}
                >
                  Ekspor Data ESG (CSV/Excel)
                </Button>
              </div>
            </div>

            {/* Pilihan Paket Kontrak */}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/15 pt-3">
              <span className="text-[11px] font-medium text-white/80">Simulasi tier paket:</span>
              {PBF_CONTRACT_TIERS.map((t) => {
                const active = t.id === selectedTierId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTierId(t.id)}
                    aria-pressed={active}
                    className={cx(
                      'min-h-[36px] rounded-full px-3 text-[11px] font-semibold transition',
                      active ? 'bg-light text-deep' : 'bg-white/10 text-white hover:bg-white/20',
                    )}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4 Metrik Kunci PBF — garis pemisah 1px rapi di 2×2 ponsel maupun 4×1 desktop */}
          <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
            <div className="bg-card p-4">
              <p className="text-[12px] font-medium text-ink-2">Titik aktif</p>
              <p className="mt-1 font-heading text-kpi text-deep">{tier.pointsCount}</p>
              <p className="mt-0.5 text-[11px] font-medium text-mid">
                {tier.pharmacyCount} apotek + {tier.campusCount} titik kampus co-branding
              </p>
            </div>

            <div className="bg-card p-4">
              <p className="text-[12px] font-medium text-ink-2">Kg terpilah triwulan</p>
              <p className="mt-1 font-heading text-kpi text-deep">{fmtKg(compartmentKg.total, 1)}</p>
              <p className="mt-0.5 text-[11px] text-ink-2">
                A {fmtNum(compartmentKg.A, 1)} · B {fmtNum(compartmentKg.B, 1)} · C {fmtNum(compartmentKg.C, 1)} kg
              </p>
            </div>

            <div className="bg-card p-4">
              <p className="text-[12px] font-medium text-ink-2">Pemakaian kuota tahunan</p>
              <p className="mt-1 font-heading text-kpi text-mid">{quotaPct}%</p>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface">
                <div className="h-full rounded-full bg-mid" style={{ width: `${quotaPct}%` }} />
              </div>
              <p className="mt-1 text-[11px] text-ink-2">
                {fmtKg(compartmentKg.total, 1)} / {annualQuotaKg} kg ({tier.annualQuotaPerPointKg} kg/titik/thn)
              </p>
            </div>

            <div className="bg-card p-4">
              <p className="text-[12px] font-medium text-ink-2">Penghematan B3 kemasan sekunder</p>
              <p className="mt-1 font-heading text-kpi text-ok">{fmtRupiah(secondarySavingsRp)}</p>
              <p className="mt-0.5 text-[11px] text-ink-2">
                {fmtKg(compartmentKg.C, 1)} × {fmtRupiah(B3_COST_PER_KG)}/kg
              </p>
            </div>
          </div>
        </section>

        {/* Grafik Batang Kg Terpilah per Kompartemen + Kartu Penghematan B3 */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="card space-y-3 p-4 sm:p-5 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-heading text-h2 text-deep">Kg Terpilah Triwulan per Kompartemen</h2>
                <p className="text-[12px] text-ink-2">
                  Pemisahan di dropbox memastikan dus &amp; brosur tidak ikut dibayar sebagai limbah B3.
                </p>
              </div>
              <span className="rounded-full bg-tint px-3 py-1 font-heading text-[12px] font-bold text-deep">
                Total: {fmtKg(compartmentKg.total, 1)}
              </span>
            </div>

            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 12, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#D4E3E7" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#0B2B3C', fontWeight: 600 }} />
                  <YAxis tick={{ fontSize: 12, fill: '#4D616B' }} unit=" kg" />
                  <Tooltip
                    formatter={(val: number) => [fmtKg(val, 1), 'Berat terpilah']}
                    contentStyle={{ borderRadius: 10, borderColor: '#D4E3E7', fontSize: 12 }}
                  />
                  <Bar dataKey="kg" radius={[10, 10, 0, 0]} maxBarSize={68}>
                    {barData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {barData.map((b) => (
                <div
                  key={b.name}
                  className="rounded-input border border-line bg-surface p-2.5 text-center"
                >
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: b.color }}
                    aria-hidden="true"
                  />
                  <p className="mt-0.5 text-[11px] font-semibold text-deep">{b.name}</p>
                  <p className="font-heading text-[15px] font-bold" style={{ color: b.color }}>
                    {fmtKg(b.kg, 1)}
                  </p>
                  <p className="text-[10px] leading-tight text-ink-2">{b.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Kartu Penghematan B3 & Kepatuhan */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-5">
            <div className="card space-y-3 border-ok/35 bg-gradient-to-br from-white to-compC-bg/50 p-4 sm:p-5">
              <div className="flex items-center gap-2.5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-input bg-ok text-white">
                  <Leaf size={20} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-heading text-h2 text-deep">Penghematan B3 Kemasan Sekunder</h2>
                  <p className="text-[12px] text-ink-2">Dialihkan ke pendaur ulang kertas mitra</p>
                </div>
              </div>

              <div className="rounded-input bg-white p-3.5 shadow-sm">
                <p className="text-[12px] text-ink-2">Rumus penghematan pemusnahan B3:</p>
                <p className="mt-1 font-mono text-[13px] font-semibold text-deep">
                  {fmtKg(compartmentKg.C, 1)} × {fmtRupiah(B3_COST_PER_KG)}/kg
                </p>
                <p className="mt-1 font-heading text-[26px] font-bold text-ok">{fmtRupiah(secondarySavingsRp)}</p>
              </div>

              <p className="text-[12px] leading-5 text-ink-2">
                Tanpa pemilahan tiga kompartemen, dus karton dan brosur ikut dibakar dengan tarif limbah B3
                Rp15.000/kg. Pemilahan di Kompartemen C menghemat biaya sekaligus menambah bukti kontribusi ESG.
              </p>
            </div>

            <div className="card space-y-2 p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-[14px] font-semibold text-deep">Kepatuhan Hukum Limbah B3</h3>
                <span className="rounded-full bg-compC-bg px-2.5 py-0.5 text-[11px] font-bold text-ok">
                  {reconcileStats.matchRatePct}% Cocok
                </span>
              </div>
              <p className="text-[12px] leading-5 text-ink-2">
                Kantong A &amp; B dijemput dan dimusnahkan langsung oleh pengelola limbah B3 berizin (bukan armada CDOB
                PBF dan bukan oleh SISA), dengan jejak per nomor segel dari lokasi hingga berita acara pemusnahan.
              </p>
            </div>
          </div>
        </section>

        {/* Chain of Custody (Jejak per Nomor Segel) */}
        <section className="card overflow-hidden">
          <div className="flex flex-col justify-between gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:p-5">
            <div>
              <h2 className="font-heading text-h2 text-deep">Chain of Custody (Jejak per Nomor Segel)</h2>
              <p className="text-[12px] text-ink-2">
                Toleransi rekonsiliasi berat lokasi vs timbang ulang pengelola B3 adalah ±0,1 kg.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-56 sm:flex-none">
                <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
                <label htmlFor="pbf-seal-search" className="sr-only">
                  Cari nomor segel atau lokasi
                </label>
                <input
                  id="pbf-seal-search"
                  type="search"
                  value={searchSeal}
                  onChange={(e) => setSearchSeal(e.target.value)}
                  placeholder="Cari #00412-A-017…"
                  className="input pl-8 text-[13px]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter status rekonsiliasi">
                {(
                  [
                    ['semua', 'Semua'],
                    ['cocok', 'Cocok'],
                    ['selisih', 'Selisih'],
                    ['menunggu', 'Menunggu'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setStatusFilter(key)}
                    aria-pressed={statusFilter === key}
                    className={cx('chip', statusFilter === key ? 'chip-on' : 'chip-off')}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Tampilan Kartu Rapi Khusus Ponsel (< 640px) agar mudah dibaca tanpa gulir horizontal */}
          <div className="divide-y divide-line sm:hidden">
            {filteredBags.slice(0, 8).map((bag) => {
              const status = getReconcileStatus(bag);
              const comp = COMPARTMENTS[bag.compartment];
              return (
                <article key={`m-${bag.id}`} className={cx('space-y-2 p-4', bag.isUser && 'bg-tint/40')}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-full font-heading text-[11px] font-bold text-white"
                        style={{ backgroundColor: comp.color }}
                      >
                        {bag.compartment}
                      </span>
                      <div>
                        <p className="font-mono text-[13px] font-bold text-deep">{bag.sealNumber}</p>
                        <p className="text-[11px] text-ink-2">
                          {bag.pointName} · {fmtDateShort(bag.sealedAt)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={cx(
                        'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                        status === 'cocok'
                          ? 'bg-compC-bg text-ok'
                          : status === 'selisih'
                            ? 'bg-warn-bg text-warn'
                            : 'bg-tint text-mid',
                      )}
                    >
                      {status === 'cocok' ? 'Cocok' : status === 'selisih' ? 'Selisih' : 'Menunggu'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-input bg-surface px-3 py-2 text-[12px]">
                    <span className="text-ink-2">
                      Lokasi: <b className="text-deep">{fmtKg(bag.locationWeightKg, 1)}</b>
                    </span>
                    <span className="text-ink-2">
                      Timbang ulang:{' '}
                      <b className="text-mid">{bag.reweighKg !== null ? fmtKg(bag.reweighKg, 1) : '—'}</b>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewBag(bag)}
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-btn border border-mid/40 bg-card px-3 text-[12px] font-semibold text-mid hover:bg-tint"
                  >
                    <FileCheck2 size={14} aria-hidden="true" />
                    Lihat Berita Acara Pemusnahan
                  </button>
                </article>
              );
            })}
          </div>

          {/* Tampilan Tabel Desktop (>= 640px) */}
          <div className="table-scroll hidden sm:block">
            <table className="w-full min-w-[780px] border-collapse text-left text-[13px]">
              <caption className="sr-only">Tabel Chain of Custody kantong bersegel Portal PBF</caption>
              <thead>
                <tr className="border-b border-line bg-tint/70 text-[11px] font-semibold uppercase tracking-[0.3px] text-deep">
                  <th scope="col" className="px-4 py-3">Nomor Segel</th>
                  <th scope="col" className="px-3 py-3">Lokasi</th>
                  <th scope="col" className="px-2.5 py-3">Komp.</th>
                  <th scope="col" className="px-3 py-3">Tanggal Segel</th>
                  <th scope="col" className="px-3 py-3 text-right">Berat Lokasi</th>
                  <th scope="col" className="px-3 py-3 text-right">Timbang Ulang B3</th>
                  <th scope="col" className="px-3 py-3">Status</th>
                  <th scope="col" className="px-4 py-3 text-right">Bukti Audit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {filteredBags.map((bag) => {
                  const status = getReconcileStatus(bag);
                  const comp = COMPARTMENTS[bag.compartment];
                  return (
                    <tr key={bag.id} className={cx('hover:bg-surface', bag.isUser && 'bg-tint/40')}>
                      <td className="px-4 py-3 font-mono font-bold text-deep">
                        <div className="flex items-center gap-1.5">
                          <span>{bag.sealNumber}</span>
                          {bag.isUser && (
                            <span className="rounded bg-mid px-1.5 py-0.5 font-sans text-[9px] font-bold text-white">
                              BARU
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-medium text-deep">{bag.pointName}</div>
                        <div className="text-[11px] text-ink-2">
                          {bag.pointCode} · Kec. {bag.kecamatan}
                        </div>
                      </td>
                      <td className="px-2.5 py-3">
                        <span
                          className="inline-grid h-6 w-6 place-items-center rounded-full font-heading text-[11px] font-bold text-white"
                          style={{ backgroundColor: comp.color }}
                        >
                          {bag.compartment}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-ink-2">{fmtDateShort(bag.sealedAt)}</td>
                      <td className="px-3 py-3 text-right font-semibold text-deep">
                        {fmtKg(bag.locationWeightKg, 1)}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold text-deep">
                        {bag.reweighKg !== null ? fmtKg(bag.reweighKg, 1) : '—'}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={cx(
                            'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                            status === 'cocok'
                              ? 'bg-compC-bg text-ok'
                              : status === 'selisih'
                                ? 'bg-warn-bg text-warn'
                                : 'bg-tint text-mid',
                          )}
                        >
                          {status === 'cocok' && <CheckCircle2 size={12} aria-hidden="true" />}
                          {status === 'selisih' && <AlertTriangle size={12} aria-hidden="true" />}
                          {status === 'menunggu' && <Clock size={12} aria-hidden="true" />}
                          {status === 'cocok' ? 'Cocok' : status === 'selisih' ? 'Selisih' : 'Menunggu'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setPreviewBag(bag)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-btn border border-mid/40 bg-card px-3 text-[12px] font-semibold text-mid transition hover:bg-tint"
                        >
                          <FileCheck2 size={14} aria-hidden="true" />
                          Berita Acara Pemusnahan
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Perbandingan Antarcabang (Opsional, Ringkas) */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
            <div className="flex items-center gap-2">
              <TrendingUp size={18} className="text-mid" aria-hidden="true" />
              <h2 className="font-heading text-h2 text-deep">Perbandingan Antarcabang PBF Mitra (Simulasi)</h2>
            </div>
            <Building2 size={17} className="text-ink-3" aria-hidden="true" />
          </div>

          {/* Kartu Ringkas Antarcabang di Ponsel */}
          <div className="divide-y divide-line sm:hidden">
            {branchesLive.map((row, idx) => (
              <div key={`mb-${row.branch}`} className={cx('space-y-1.5 p-4 text-[12px]', idx === 0 && 'bg-tint/35')}>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-deep">{row.branch}</p>
                  <span
                    className={cx(
                      'shrink-0 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold',
                      row.maturitasStatus === 'Siap Audit' ? 'bg-compC-bg text-ok' : 'bg-warn-bg text-warn',
                    )}
                  >
                    {row.maturitasStatus}
                  </span>
                </div>
                <p className="text-ink-2">
                  {row.packageName} · <b>{row.activePoints} titik</b> · <b>{fmtKg(row.quarterlyKg, 1)}</b> · Cocok{' '}
                  <b className="text-ok">{row.matchRatePct}%</b>
                </p>
              </div>
            ))}
          </div>

          {/* Tabel Antarcabang di Desktop */}
          <div className="table-scroll hidden sm:block">
            <table className="w-full min-w-[540px] border-collapse text-left text-[13px]">
              <caption className="sr-only">Perbandingan kinerja ABSO antarcabang PBF</caption>
              <thead>
                <tr className="border-b border-line bg-tint/60 text-[11px] font-semibold text-deep">
                  <th scope="col" className="px-4 py-2.5">Cabang PBF</th>
                  <th scope="col" className="px-3 py-2.5">Paket</th>
                  <th scope="col" className="px-3 py-2.5 text-right">Titik Aktif</th>
                  <th scope="col" className="px-3 py-2.5 text-right">Kg Triwulan</th>
                  <th scope="col" className="px-3 py-2.5 text-right">Rekonsiliasi Cocok</th>
                  <th scope="col" className="px-4 py-2.5">Status Maturitas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {branchesLive.map((row, idx) => (
                  <tr key={row.branch} className={cx(idx === 0 && 'bg-tint/35 font-medium')}>
                    <td className="px-4 py-2.5 font-semibold text-deep">{row.branch}</td>
                    <td className="px-3 py-2.5 text-ink-2">{row.packageName}</td>
                    <td className="px-3 py-2.5 text-right">{row.activePoints} titik</td>
                    <td className="px-3 py-2.5 text-right font-semibold text-deep">{fmtKg(row.quarterlyKg, 1)}</td>
                    <td className="px-3 py-2.5 text-right font-semibold text-ok">{row.matchRatePct}%</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={cx(
                          'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                          row.maturitasStatus === 'Siap Audit' ? 'bg-compC-bg text-ok' : 'bg-warn-bg text-warn',
                        )}
                      >
                        {row.maturitasStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Footer Portal PBF */}
        <footer className="flex flex-wrap items-center justify-between gap-2 pb-4 text-[12px] text-ink-2">
          <span>SISA · Prototipe Data Simulasi · Nama PBF &amp; lokasi bersifat fiktif.</span>
          <button
            type="button"
            onClick={() => {
              resetDemo();
              showToast('Data demo berhasil direset');
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-btn border border-line bg-card px-3 font-semibold text-ink-2 hover:bg-tint"
          >
            <RotateCcw size={14} aria-hidden="true" />
            Reset data demo
          </button>
        </footer>
      </main>

      {/* Modal Pratinjau Berita Acara Pemusnahan */}
      <ModalDialog
        open={Boolean(previewBag)}
        title={
          previewBag?.compartment === 'C'
            ? 'Berita Acara Daur Ulang Kemasan Sekunder'
            : 'Berita Acara Pemusnahan Limbah B3'
        }
        subtitle="Pratinjau dokumen bukti audit ABSO · Data simulasi"
        onClose={() => setPreviewBag(null)}
        maxWidthClass="w-[min(94vw,600px)]"
      >
        {previewBag && (() => {
          const status = getReconcileStatus(previewBag);
          const diff =
            previewBag.reweighKg !== null ? Math.abs(previewBag.locationWeightKg - previewBag.reweighKg) : 0;
          return (
            <div className="space-y-4">
              <div className="rounded-card border border-line bg-surface p-4">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line pb-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.7px] text-mid">
                      SISA · CHAIN OF CUSTODY · DATA SIMULASI
                    </p>
                    <p className="mt-0.5 font-mono text-[14px] font-bold text-deep">
                      {previewBag.destructionCertNo ?? `BAP-B3/2027/Q1/${previewBag.sealNumber.replace('#', '')}`}
                    </p>
                  </div>
                  <span
                    className={cx(
                      'rounded-full px-2.5 py-1 text-[11px] font-bold',
                      status === 'cocok'
                        ? 'bg-compC-bg text-ok'
                        : status === 'selisih'
                          ? 'bg-warn-bg text-warn'
                          : 'bg-tint text-mid',
                    )}
                  >
                    {status === 'cocok'
                      ? 'COCOK (toleransi ±0,1 kg)'
                      : status === 'selisih'
                        ? `SELISIH (${fmtNum(diff, 2)} kg)`
                        : 'MENUNGGU TIMBANG ULANG'}
                  </span>
                </div>

                <dl className="mt-3 grid grid-cols-1 gap-2 text-[12px] sm:grid-cols-2">
                  <div>
                    <dt className="text-ink-2">Nomor Segel</dt>
                    <dd className="font-mono font-bold text-deep">{previewBag.sealNumber}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-2">Titik Dropbox Asal</dt>
                    <dd className="font-semibold text-deep">
                      {previewBag.pointName} ({previewBag.pointCode})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-2">Kompartemen &amp; Jalur</dt>
                    <dd className="font-semibold text-deep">
                      Komp. {previewBag.compartment} · {COMPARTMENTS[previewBag.compartment].shortName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-2">Tanggal Segel</dt>
                    <dd className="font-semibold text-deep">
                      {fmtDateShort(previewBag.sealedAt)} ({previewBag.durationSeconds} detik)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-2">Berat di Lokasi</dt>
                    <dd className="font-bold text-deep">{fmtKg(previewBag.locationWeightKg, 1)}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-2">Berat Timbang Ulang Pengelola</dt>
                    <dd className="font-bold text-mid">
                      {previewBag.reweighKg !== null ? fmtKg(previewBag.reweighKg, 1) : 'Belum tercatat'}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-ink-2">Pengelola Berizin / Mitra Penerima</dt>
                    <dd className="font-semibold text-deep">{previewBag.handlerName}</dd>
                  </div>
                </dl>

                {previewBag.signatureDataUrl && (
                  <div className="mt-3 border-t border-line pt-3">
                    <p className="text-[11px] font-medium text-ink-2">Tanda tangan digital serah terima lokasi:</p>
                    <img
                      src={previewBag.signatureDataUrl}
                      alt={`Tanda tangan digital ${previewBag.sealNumber}`}
                      className="mt-1.5 h-16 rounded-input border border-line bg-white object-contain p-1"
                    />
                  </div>
                )}
              </div>

              <p className="text-[11px] text-ink-2">
                Dokumen pratinjau simulasi untuk verifikasi audit Program Maturitas PBF BPOM. SISA tidak pernah
                memegang atau mengangkut limbah B3 pada fase komersial.
              </p>

              <div className="grid grid-cols-2 gap-2.5">
                <Button variant="secondary" size="sm" onClick={() => setPreviewBag(null)}>
                  Tutup
                </Button>
                <Button
                  variant="gradient"
                  size="sm"
                  icon={<Printer size={15} />}
                  onClick={() => {
                    printBagDestructionCertificate(previewBag);
                    showToast(`Mencetak Berita Acara ${previewBag.sealNumber}…`);
                  }}
                >
                  Cetak / Simpan PDF
                </Button>
              </div>
            </div>
          );
        })()}
      </ModalDialog>
    </div>
  );
}
