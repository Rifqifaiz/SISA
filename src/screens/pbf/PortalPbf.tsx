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
  Route,
  Search,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { Logo } from '../../components/Logo';
import { RoleSwitch } from '../../components/Screen';
import { Button } from '../../components/Button';
import { Disclosure } from '../../components/Disclosure';
import { MilkRunRouteMap } from '../../components/MilkRunRouteMap';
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
    clusters,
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
      { name: 'Komp. A', label: 'Antibiotik/Hormon', kg: compartmentKg.A, color: '#C2544B' },
      { name: 'Komp. B', label: 'Obat Lain', kg: compartmentKg.B, color: '#16697A' },
      { name: 'Komp. C', label: 'Dus & Brosur', kg: compartmentKg.C, color: '#3D9A5B' },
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

  if (!pbfSession) return <PbfLoginGate />;

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      {/* Header Bersih & Eksekutif */}
      <header className="sticky top-0 z-30 border-b border-deep/15 bg-deep text-white shadow-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Logo size={38} variant="glass" />
            <div className="min-w-0">
              <h1 className="truncate font-heading text-[16px] font-bold sm:text-[18px]">{PBF_HEADER_TITLE}</h1>
              <p className="truncate text-[12px] text-white/80">
                {pbfSession.apjName} · {pbfSession.contractCode}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/konsol"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 text-[12.5px] font-semibold text-white hover:bg-white/20"
            >
              <ShieldCheck size={15} className="text-light" aria-hidden="true" />
              Konsol
            </Link>
            <button
              type="button"
              onClick={() => {
                logoutPbf();
                showToast('Keluar dari Portal PBF');
              }}
              aria-label="Keluar dari Portal PBF"
              className="grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20"
            >
              <LogOut size={16} aria-hidden="true" />
            </button>
            <RoleSwitch tone="glass" label="Peran" />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-5 sm:px-6">
        {/* Ringkasan Kontrak & Tombol 1-Klik */}
        <section className="card overflow-hidden">
          <div className="bg-gradient-to-r from-deep via-mid to-mid-2 p-5 text-white">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <p className="text-[12px] font-medium text-light">{tier.periodLabel} · Siap Audit Maturitas BPOM</p>
                <h2 className="mt-0.5 font-heading text-[20px] font-bold sm:text-[22px]">
                  Ringkasan Paket ABSO Terkelola
                </h2>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  variant="white"
                  icon={<FileText size={16} className="text-mid" />}
                  onClick={() => {
                    downloadMaturitasPdf(exportPayload);
                    showToast('Menyiapkan Laporan Triwulan Maturitas (PDF)…');
                  }}
                >
                  Unduh Laporan Maturitas (PDF)
                </Button>
                <Button
                  variant="glass"
                  icon={<FileSpreadsheet size={16} className="text-light" />}
                  onClick={() => {
                    downloadEsgCsv(exportPayload);
                    showToast('Data ESG (CSV) berhasil diunduh');
                  }}
                >
                  Ekspor ESG (CSV)
                </Button>
              </div>
            </div>

            {/* Pilihan Paket Ringkas */}
            <div className="mt-4 flex flex-wrap gap-2 border-t border-white/15 pt-3.5">
              {PBF_CONTRACT_TIERS.map((t) => {
                const active = t.id === selectedTierId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTierId(t.id)}
                    aria-pressed={active}
                    className={cx(
                      'min-h-[36px] rounded-full px-3.5 text-[12px] font-semibold transition',
                      active ? 'bg-light text-deep' : 'bg-white/10 text-white hover:bg-white/20',
                    )}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4 Metrik Kunci PBF — lega & bersih */}
          <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
            <div className="bg-card p-4">
              <p className="text-[12.5px] text-ink-2">Titik aktif</p>
              <p className="mt-1 font-heading text-kpi text-deep">{tier.pointsCount}</p>
              <p className="mt-0.5 text-[12px] font-medium text-mid">
                {tier.pharmacyCount} apotek · {tier.campusCount} kampus
              </p>
            </div>

            <div className="bg-card p-4">
              <p className="text-[12.5px] text-ink-2">Kg triwulan</p>
              <p className="mt-1 font-heading text-kpi text-deep">{fmtKg(compartmentKg.total, 1)}</p>
              <p className="mt-0.5 text-[12px] text-ink-2">Cocok {reconcileStats.matchRatePct}%</p>
            </div>

            <div className="bg-card p-4">
              <p className="text-[12.5px] text-ink-2">Kuota tahunan</p>
              <p className="mt-1 font-heading text-kpi text-mid">{quotaPct}%</p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface">
                <div className="h-full rounded-full bg-mid" style={{ width: `${quotaPct}%` }} />
              </div>
            </div>

            <div className="bg-card p-4">
              <p className="text-[12.5px] text-ink-2">Hemat B3 (Komp. C)</p>
              <p className="mt-1 font-heading text-kpi text-ok">{fmtRupiah(secondarySavingsRp)}</p>
              <p className="mt-0.5 text-[12px] text-ink-2">{fmtKg(compartmentKg.C, 1)} kertas</p>
            </div>
          </div>
        </section>

        {/* Grafik Kompartemen + Kartu Penghematan */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="card space-y-4 p-5 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-h2 text-deep">Kg Terpilah per Kompartemen</h2>
              <span className="rounded-full bg-tint px-3 py-1 font-heading text-[12.5px] font-bold text-deep">
                {fmtKg(compartmentKg.total, 1)}
              </span>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#D4E3E7" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#0B2B3C', fontWeight: 600 }} />
                  <YAxis tick={{ fontSize: 12, fill: '#4D616B' }} unit=" kg" />
                  <Tooltip
                    formatter={(val: number) => [fmtKg(val, 1), 'Berat']}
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

            <div className="grid grid-cols-3 gap-2.5">
              {barData.map((b) => (
                <div key={b.name} className="rounded-input bg-surface p-3 text-center">
                  <p className="text-[12px] font-semibold text-deep">{b.name}</p>
                  <p className="mt-0.5 font-heading text-[16px] font-bold" style={{ color: b.color }}>
                    {fmtKg(b.kg, 1)}
                  </p>
                  <p className="text-[11px] text-ink-2">{b.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4 lg:col-span-5">
            <div className="card space-y-3 border-ok/35 bg-gradient-to-br from-white to-compC-bg/45 p-5">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-input bg-ok text-white">
                  <Leaf size={20} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-heading text-h2 text-deep">Penghematan B3</h2>
                  <p className="text-[12.5px] text-ink-2">Kemasan sekunder didaur ulang</p>
                </div>
              </div>

              <div className="rounded-input bg-white p-4 shadow-sm">
                <p className="font-heading text-[28px] font-bold text-ok">{fmtRupiah(secondarySavingsRp)}</p>
                <p className="mt-1 font-mono text-[12.5px] text-ink-2">
                  {fmtKg(compartmentKg.C, 1)} × {fmtRupiah(B3_COST_PER_KG)}/kg
                </p>
              </div>
            </div>

            {/* Detail Kontrak & Kepatuhan B3 dalam menu lipat */}
            <Disclosure title="Detail kontrak & kepatuhan B3" subtitle={`Kuota ${annualQuotaKg} kg/thn`}>
              <div className="space-y-2.5 text-[13px] leading-relaxed text-ink-2">
                <p>
                  <b className="text-deep">Tarif paket:</b> {tier.priceLabel} ({tier.activationLabel}).
                </p>
                <p>
                  <b className="text-deep">Kuota:</b> {tier.annualQuotaPerPointKg} kg/titik/tahun (total {annualQuotaKg}{' '}
                  kg/tahun).
                </p>
                <p>
                  <b className="text-deep">Kepatuhan hukum B3:</b> Kantong A &amp; B dijemput pengelola limbah B3
                  berizin (bukan armada PBF maupun SISA). Dus &amp; brosur di Kompartemen C tidak ikut dibayar sebagai
                  B3.
                </p>
              </div>
            </Disclosure>
          </div>
        </section>

        {/* Peta Rute Pengambilan Gabungan (Milk-Run B3) untuk PBF */}
        <Disclosure
          defaultOpen
          title="Peta Rute Jemput B3 (Milk-Run)"
          subtitle="Pengambilan gabungan antar apotek & kampus langsung ke pengelola limbah B3 berizin"
          badge="3 klaster"
          icon={
            <span className="grid h-9 w-9 place-items-center rounded-input bg-tint text-mid">
              <Route size={18} aria-hidden="true" />
            </span>
          }
        >
          <MilkRunRouteMap clusters={clusters} heightClass="h-[320px] sm:h-[360px]" />
        </Disclosure>

        {/* Chain of Custody */}
        <section className="card overflow-hidden">
          <div className="flex flex-col justify-between gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:p-5">
            <div>
              <h2 className="font-heading text-h2 text-deep">Chain of Custody</h2>
              <p className="text-[12.5px] text-ink-2">Ketuk berita acara pada tiap nomor segel untuk bukti audit.</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-52 sm:flex-none">
                <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
                <label htmlFor="pbf-seal-search" className="sr-only">
                  Cari nomor segel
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

              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter status">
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

          {/* Kartu Mobile */}
          <div className="divide-y divide-line sm:hidden">
            {filteredBags.slice(0, 8).map((bag) => {
              const status = getReconcileStatus(bag);
              const comp = COMPARTMENTS[bag.compartment];
              return (
                <article key={`m-${bag.id}`} className={cx('space-y-2.5 p-4', bag.isUser && 'bg-tint/35')}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-full font-heading text-[11px] font-bold text-white"
                        style={{ backgroundColor: comp.color }}
                      >
                        {bag.compartment}
                      </span>
                      <div>
                        <p className="font-mono text-[13.5px] font-bold text-deep">{bag.sealNumber}</p>
                        <p className="text-[12px] text-ink-2">{bag.pointName}</p>
                      </div>
                    </div>
                    <span
                      className={cx(
                        'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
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
                  <div className="flex items-center justify-between text-[12.5px] text-ink-2">
                    <span>
                      Lokasi <b className="text-deep">{fmtKg(bag.locationWeightKg, 1)}</b> · B3{' '}
                      <b className="text-mid">{bag.reweighKg !== null ? fmtKg(bag.reweighKg, 1) : '—'}</b>
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewBag(bag)}
                      className="font-semibold text-mid underline"
                    >
                      Berita Acara
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Tabel Desktop */}
          <div className="table-scroll hidden sm:block">
            <table className="w-full min-w-[740px] border-collapse text-left text-[13px]">
              <caption className="sr-only">Chain of Custody Portal PBF</caption>
              <thead>
                <tr className="border-b border-line bg-tint/60 text-[12px] font-semibold text-deep">
                  <th scope="col" className="px-4 py-3">Nomor Segel</th>
                  <th scope="col" className="px-3 py-3">Lokasi</th>
                  <th scope="col" className="px-3 py-3">Tanggal</th>
                  <th scope="col" className="px-3 py-3 text-right">Lokasi</th>
                  <th scope="col" className="px-3 py-3 text-right">Timbang B3</th>
                  <th scope="col" className="px-3 py-3">Status</th>
                  <th scope="col" className="px-4 py-3 text-right">Bukti</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {filteredBags.map((bag) => {
                  const status = getReconcileStatus(bag);
                  return (
                    <tr key={bag.id} className={cx('hover:bg-surface', bag.isUser && 'bg-tint/35')}>
                      <td className="px-4 py-3 font-mono font-bold text-deep">{bag.sealNumber}</td>
                      <td className="px-3 py-3 text-ink-2">{bag.pointName}</td>
                      <td className="px-3 py-3 text-ink-2">{fmtDateShort(bag.sealedAt)}</td>
                      <td className="px-3 py-3 text-right font-semibold text-deep">{fmtKg(bag.locationWeightKg, 1)}</td>
                      <td className="px-3 py-3 text-right font-semibold text-deep">
                        {bag.reweighKg !== null ? fmtKg(bag.reweighKg, 1) : '—'}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={cx(
                            'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold',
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
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-btn border border-mid/40 bg-card px-3 text-[12px] font-semibold text-mid hover:bg-tint"
                        >
                          <FileCheck2 size={14} aria-hidden="true" />
                          Berita Acara
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Perbandingan Antarcabang dalam menu lipat */}
        <Disclosure
          title="Perbandingan Antarcabang PBF"
          subtitle="Lihat perbandingan 3 cabang simulasi"
          icon={<TrendingUp size={18} className="text-mid" aria-hidden="true" />}
        >
          <div className="table-scroll">
            <table className="w-full min-w-[500px] border-collapse text-left text-[13px]">
              <caption className="sr-only">Perbandingan cabang PBF</caption>
              <thead>
                <tr className="border-b border-line text-[12px] text-ink-2">
                  <th scope="col" className="py-2 pr-3">Cabang</th>
                  <th scope="col" className="px-3 py-2 text-right">Titik</th>
                  <th scope="col" className="px-3 py-2 text-right">Kg Triwulan</th>
                  <th scope="col" className="px-3 py-2 text-right">Cocok</th>
                  <th scope="col" className="py-2 pl-3 text-right">Maturitas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {branchesLive.map((row, idx) => (
                  <tr key={row.branch} className={cx(idx === 0 && 'font-semibold')}>
                    <td className="py-2.5 pr-3 text-deep">{row.branch}</td>
                    <td className="px-3 py-2.5 text-right text-ink-2">{row.activePoints}</td>
                    <td className="px-3 py-2.5 text-right text-deep">{fmtKg(row.quarterlyKg, 1)}</td>
                    <td className="px-3 py-2.5 text-right text-ok">{row.matchRatePct}%</td>
                    <td className="py-2.5 pl-3 text-right">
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
        </Disclosure>

        <footer className="flex flex-wrap items-center justify-between gap-2 pb-4 text-[12px] text-ink-2">
          <span className="inline-flex items-center gap-1.5">
            <Building2 size={14} aria-hidden="true" />
            Data simulasi · Nama PBF &amp; lokasi fiktif
          </span>
          <button
            type="button"
            onClick={() => {
              resetDemo();
              showToast('Data demo berhasil direset');
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-btn border border-line bg-card px-3 font-semibold text-ink-2 hover:bg-tint"
          >
            <RotateCcw size={14} aria-hidden="true" />
            Reset demo
          </button>
        </footer>
      </main>

      {/* Modal Pratinjau Berita Acara Pemusnahan */}
      <ModalDialog
        open={Boolean(previewBag)}
        title={previewBag?.compartment === 'C' ? 'Berita Acara Daur Ulang' : 'Berita Acara Pemusnahan B3'}
        subtitle="Pratinjau dokumen bukti audit · Data simulasi"
        onClose={() => setPreviewBag(null)}
        maxWidthClass="w-[min(94vw,560px)]"
      >
        {previewBag && (() => {
          const status = getReconcileStatus(previewBag);
          const diff = previewBag.reweighKg !== null ? Math.abs(previewBag.locationWeightKg - previewBag.reweighKg) : 0;
          return (
            <div className="space-y-4">
              <div className="rounded-card border border-line bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                  <p className="font-mono text-[14px] font-bold text-deep">
                    {previewBag.destructionCertNo ?? `BAP-B3/2027/Q1/${previewBag.sealNumber.replace('#', '')}`}
                  </p>
                  <span
                    className={cx(
                      'rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                      status === 'cocok'
                        ? 'bg-compC-bg text-ok'
                        : status === 'selisih'
                          ? 'bg-warn-bg text-warn'
                          : 'bg-tint text-mid',
                    )}
                  >
                    {status === 'cocok'
                      ? 'COCOK'
                      : status === 'selisih'
                        ? `SELISIH (${fmtNum(diff, 2)} kg)`
                        : 'MENUNGGU'}
                  </span>
                </div>

                <dl className="mt-3 grid grid-cols-1 gap-2.5 text-[13px] sm:grid-cols-2">
                  <div>
                    <dt className="text-[12px] text-ink-2">Nomor Segel</dt>
                    <dd className="font-mono font-bold text-deep">{previewBag.sealNumber}</dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-ink-2">Lokasi</dt>
                    <dd className="font-semibold text-deep">{previewBag.pointName}</dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-ink-2">Kompartemen</dt>
                    <dd className="font-semibold text-deep">
                      {previewBag.compartment} · {COMPARTMENTS[previewBag.compartment].shortName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-ink-2">Tanggal Segel</dt>
                    <dd className="font-semibold text-deep">{fmtDateShort(previewBag.sealedAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-ink-2">Berat Lokasi</dt>
                    <dd className="font-bold text-deep">{fmtKg(previewBag.locationWeightKg, 1)}</dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-ink-2">Timbang Ulang B3</dt>
                    <dd className="font-bold text-mid">
                      {previewBag.reweighKg !== null ? fmtKg(previewBag.reweighKg, 1) : 'Belum tercatat'}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[12px] text-ink-2">Pengelola Berizin / Mitra</dt>
                    <dd className="font-semibold text-deep">{previewBag.handlerName}</dd>
                  </div>
                </dl>

                {previewBag.signatureDataUrl && (
                  <div className="mt-3 border-t border-line pt-3">
                    <p className="text-[12px] text-ink-2">Tanda tangan serah terima:</p>
                    <img
                      src={previewBag.signatureDataUrl}
                      alt={`Tanda tangan ${previewBag.sealNumber}`}
                      className="mt-1.5 h-16 rounded-input border border-line bg-white object-contain p-1"
                    />
                  </div>
                )}
              </div>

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
                    showToast(`Mencetak ${previewBag.sealNumber}…`);
                  }}
                >
                  Cetak / PDF
                </Button>
              </div>
            </div>
          );
        })()}
      </ModalDialog>
    </div>
  );
}
