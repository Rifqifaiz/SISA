import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  FlaskConical,
  LogOut,
  Recycle,
  Scale,
  Search,
  ShieldCheck,
  TableProperties,
  Truck,
  X,
} from 'lucide-react';
import { Logo } from '../../components/Logo';
import { RoleSwitch } from '../../components/Screen';
import { Button } from '../../components/Button';
import { Disclosure } from '../../components/Disclosure';
import { MilkRunRouteMap } from '../../components/MilkRunRouteMap';
import { ModalDialog } from '../../components/ModalDialog';
import KonsolLoginGate from './KonsolLoginGate';
import { ATC_RULE_TABLE } from '../../data/atcRules';
import {
  BASE_DISPOSAL_REASON_COUNTS,
  BASE_EARLY_SIGNALS_BY_DISTRICT,
  getReconcileStatus,
} from '../../data/seedData';
import { COMPARTMENTS, DISPOSAL_REASONS, type DisposalReason, type PointClaim } from '../../types';
import { cx, fmtKg, parseDecimalInput } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';

type KonsolTab = 'operasional' | 'atc' | 'livinglab' | 'sinyal';

const REJECTION_REASONS = [
  'Stiker kode titik dropbox tidak terlihat di foto',
  'Foto kemasan terlalu buram untuk verifikasi ATC',
  'Melebihi batas 1 klaim per minggu per akun',
  'Objek pada foto bukan kemasan obat sisa',
];

export default function KonsolOperator() {
  const {
    konsolSession,
    logoutKonsol,
    claims,
    sealedBags,
    clusters,
    livingLabAudits,
    compartmentKg,
    reconcileStats,
    approveClaim,
    rejectClaim,
    scheduleClusterPickup,
    recordBagReweigh,
    addLivingLabAudit,
    showToast,
  } = useSisa();

  const [tab, setTab] = useState<KonsolTab>(konsolSession?.role === 'regulator' ? 'sinyal' : 'operasional');
  const [atcQuery, setAtcQuery] = useState('');

  useEffect(() => {
    if (konsolSession?.role === 'regulator') setTab('sinyal');
    else if (konsolSession?.role === 'verifikator') setTab('operasional');
  }, [konsolSession?.role]);

  const [checkedPointVisible, setCheckedPointVisible] = useState<Record<string, boolean>>({});
  const [rejectTarget, setRejectTarget] = useState<PointClaim | null>(null);
  const [rejectReason, setRejectReason] = useState(REJECTION_REASONS[0]);
  const [reweighInputs, setReweighInputs] = useState<Record<string, string>>({});
  const [selectedClusterId, setSelectedClusterId] = useState<string>('cls-depok-barat');

  const [auditPoint, setAuditPoint] = useState('Klinik Kampus UI (#00413)');
  const [auditCorrect, setAuditCorrect] = useState('46');
  const [auditWrong, setAuditWrong] = useState('6');
  const [auditNotes, setAuditNotes] = useState('');

  const [districtFilter, setDistrictFilter] = useState('Semua');

  const pendingClaims = useMemo(() => claims.filter((c) => c.status === 'menunggu'), [claims]);
  const reviewedClaims = useMemo(() => claims.filter((c) => c.status !== 'menunggu').slice(0, 6), [claims]);

  const scheduledClusterCount = clusters.filter((c) => c.status === 'terjadwal').length;
  const readyClusterCount = clusters.filter((c) => c.status === 'siap').length;

  const filteredAtc = useMemo(() => {
    const q = atcQuery.trim().toLowerCase();
    if (!q) return ATC_RULE_TABLE;
    return ATC_RULE_TABLE.filter(
      (r) =>
        r.activeIngredient.toLowerCase().includes(q) ||
        r.exampleTrade.toLowerCase().includes(q) ||
        r.atcCode.toLowerCase().includes(q) ||
        r.atcGroup.toLowerCase().includes(q),
    );
  }, [atcQuery]);

  const districtSignals = useMemo(() => {
    const map = new Map(BASE_EARLY_SIGNALS_BY_DISTRICT.map((d) => [d.kecamatan, { ...d }]));
    for (const c of claims) {
      if (!c.isUser) continue;
      const item = map.get(c.kecamatan);
      if (item) {
        const oldAbx = Math.round((item.totalSubmissions * item.antibioticSharePct) / 100);
        const nextTotal = item.totalSubmissions + 1;
        const nextAbx = oldAbx + (c.atcCode.startsWith('J01') ? 1 : 0);
        item.totalSubmissions = nextTotal;
        item.antibioticSharePct = Math.round((nextAbx / nextTotal) * 100);
      }
    }
    const all = Array.from(map.values());
    return districtFilter === 'Semua' ? all : all.filter((d) => d.kecamatan === districtFilter);
  }, [claims, districtFilter]);

  const reasonChartData = useMemo(() => {
    const counts: Record<DisposalReason, number> = { ...BASE_DISPOSAL_REASON_COUNTS };
    for (const c of claims) {
      if (c.isUser && c.reason) counts[c.reason] = (counts[c.reason] ?? 0) + 1;
    }
    return DISPOSAL_REASONS.map((r) => ({ reason: r, total: counts[r] })).sort((a, b) => b.total - a.total);
  }, [claims]);

  const handleSaveReweigh = (bagId: string, fallbackWeight: number, sealNo: string) => {
    const raw = reweighInputs[bagId] ?? String(fallbackWeight);
    const val = parseDecimalInput(raw);
    if (!Number.isFinite(val) || val <= 0) {
      showToast('Masukkan berat valid (kg)', 'warn');
      return;
    }
    recordBagReweigh(bagId, val);
    const ok = Math.abs(fallbackWeight - val) <= 0.1 + 1e-9;
    showToast(
      ok ? `${sealNo}: ${fmtKg(val, 1)} · Cocok` : `${sealNo}: ${fmtKg(val, 1)} · Selisih`,
      ok ? 'ok' : 'warn',
    );
  };

  const handleAddAudit = (e: FormEvent) => {
    e.preventDefault();
    const okNum = Math.max(0, Number(auditCorrect) || 0);
    const badNum = Math.max(0, Number(auditWrong) || 0);
    if (okNum + badNum === 0) {
      showToast('Isi minimal 1 item sampel', 'warn');
      return;
    }
    addLivingLabAudit({ pointName: auditPoint, correctItems: okNum, wrongItems: badNum, notes: auditNotes });
    const pct = Math.round((okNum / (okNum + badNum)) * 100);
    setAuditNotes('');
    showToast(`Audit tersimpan · Ketepatan ${pct}%`);
  };

  if (!konsolSession) return <KonsolLoginGate />;

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      {/* Header Bersih */}
      <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Logo size={38} />
            <div className="min-w-0">
              <h1 className="truncate font-heading text-[17px] font-bold text-deep">Konsol Operator SISA</h1>
              <p className="truncate text-[12.5px] text-ink-2">
                {konsolSession.name} · {konsolSession.role === 'regulator' ? 'Akses Baca BPOM/Dinkes' : 'Verifikator'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/pbf"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-deep px-3.5 text-[12.5px] font-semibold text-white hover:bg-mid-dark"
            >
              <Building2 size={15} className="text-light" aria-hidden="true" />
              Portal PBF
            </Link>
            <button
              type="button"
              onClick={() => {
                logoutKonsol();
                showToast('Keluar dari Konsol');
              }}
              aria-label="Keluar"
              className="grid h-10 w-10 place-items-center rounded-full border border-line bg-card text-ink-2 hover:bg-tint"
            >
              <LogOut size={16} aria-hidden="true" />
            </button>
            <RoleSwitch label="Peran" />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-5 sm:px-6">
        {/* 4 Metrik Kunci — angka besar & label ringkas */}
        <section aria-label="Metrik operasional" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="card p-4">
            <div className="flex items-center justify-between text-[12.5px] text-ink-2">
              <span>Antrean foto</span>
              <ClipboardCheck size={16} className="text-mid" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-heading text-kpi text-deep">{pendingClaims.length}</p>
          </div>

          <div className="card p-4">
            <div className="flex items-center justify-between text-[12.5px] text-ink-2">
              <span>Kemasan sekunder daur ulang</span>
              <Recycle size={16} className="text-ok" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-heading text-kpi text-ok">{fmtKg(compartmentKg.C, 1)}</p>
          </div>

          <div className="card p-4">
            <div className="flex items-center justify-between text-[12.5px] text-ink-2">
              <span>Status rute B3</span>
              <Truck size={16} className="text-mid" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-heading text-[18px] font-bold leading-8 text-deep">
              {scheduledClusterCount} terjadwal · {readyClusterCount} siap
            </p>
          </div>

          <div className="card p-4">
            <div className="flex items-center justify-between text-[12.5px] text-ink-2">
              <span>Rekonsiliasi berat</span>
              <Scale size={16} className="text-mid-2" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-heading text-kpi text-mid">{reconcileStats.matchRatePct}%</p>
          </div>
        </section>

        {/* Tab Navigasi */}
        <nav aria-label="Modul Konsol" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {(
            [
              ['operasional', `Verifikasi & Rute (${pendingClaims.length})`, ShieldCheck],
              ['atc', `Tabel ATC (${ATC_RULE_TABLE.length})`, TableProperties],
              ['livinglab', 'Audit Living Lab', FlaskConical],
              ['sinyal', 'Sinyal Dini BPOM', Eye],
            ] as const
          ).map(([key, label, Icon]) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-btn border px-3.5 text-[13px] font-semibold transition',
                  active ? 'border-deep bg-deep text-white shadow-card' : 'border-line bg-card text-deep hover:bg-tint',
                )}
              >
                <Icon size={15} className={active ? 'text-light' : 'text-mid'} aria-hidden="true" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        {/* ==================== TAB 1: VERIFIKASI FOTO & RUTE ==================== */}
        {tab === 'operasional' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Kiri: Antrean Verifikasi Foto */}
            <section className="space-y-3 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-h2 text-deep">Verifikasi Foto Poin</h2>
                <span className="rounded-full bg-tint px-2.5 py-0.5 text-[12px] font-semibold text-mid">
                  {pendingClaims.length} menunggu
                </span>
              </div>

              {pendingClaims.length === 0 ? (
                <div className="card p-5 text-center text-small text-ink-2">
                  Antrean kosong. Klaim baru dari Web Warga akan muncul di sini.
                </div>
              ) : (
                pendingClaims.map((claim) => {
                  const visibleChecked = checkedPointVisible[claim.id] ?? claim.pointCodeVisible;
                  const comp = COMPARTMENTS[claim.recommendedCompartment];
                  const weeklySafe = claim.weeklyClaimCountAtSubmit === 0;
                  return (
                    <article
                      key={claim.id}
                      className={cx('card space-y-3 p-4', claim.isUser && 'border-mid/60 ring-1 ring-mid/30')}
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={claim.photoUrl}
                          alt={claim.photoLabel}
                          className="h-16 w-16 shrink-0 rounded-input border border-line bg-white object-contain p-1"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate font-heading text-[14.5px] font-semibold text-deep">
                              {claim.aiDetectedDrug}
                            </p>
                            <span
                              className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold text-white"
                              style={{ backgroundColor: comp.color }}
                            >
                              Komp. {claim.recommendedCompartment}
                            </span>
                          </div>
                          <p className="text-[12.5px] text-ink-2">
                            {claim.aiActiveIngredient} · <span className="font-mono font-semibold text-deep">{claim.atcCode}</span>
                          </p>
                          <p className="mt-0.5 text-[12px] text-ink-2">
                            {claim.pointCode} · {claim.accountName}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-input bg-surface px-3 py-2 text-[12px]">
                        <label className="flex cursor-pointer items-center gap-2 font-medium text-deep">
                          <input
                            type="checkbox"
                            checked={visibleChecked}
                            onChange={(e) =>
                              setCheckedPointVisible((prev) => ({ ...prev, [claim.id]: e.target.checked }))
                            }
                            className="h-4 w-4 accent-mid"
                          />
                          <span>Kode titik terlihat</span>
                        </label>
                        <span className={weeklySafe ? 'font-semibold text-ok' : 'font-semibold text-compA'}>
                          Klaim minggu ini: {claim.weeklyClaimCountAtSubmit}/1
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          size="sm"
                          variant="primary"
                          disabled={!visibleChecked}
                          icon={<Check size={15} />}
                          onClick={() => {
                            approveClaim(claim.id);
                            showToast(`Disetujui · +20 poin ke ${claim.accountName}`);
                          }}
                        >
                          Setujui (+20)
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={<X size={15} />}
                          onClick={() => {
                            setRejectTarget(claim);
                            setRejectReason(REJECTION_REASONS[0]);
                          }}
                        >
                          Tolak
                        </Button>
                      </div>
                    </article>
                  );
                })
              )}

              {reviewedClaims.length > 0 && (
                <Disclosure title="Riwayat terverifikasi" badge={`${reviewedClaims.length}`}>
                  <ul className="divide-y divide-line/70 text-[12.5px]">
                    {reviewedClaims.map((c) => (
                      <li key={c.id} className="flex items-center justify-between gap-2 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-deep">{c.aiDetectedDrug}</p>
                          <p className="truncate text-[12px] text-ink-2">{c.accountName}</p>
                        </div>
                        <span
                          className={cx(
                            'shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                            c.status === 'disetujui' ? 'bg-compC-bg text-ok' : 'bg-compA-bg text-compA',
                          )}
                        >
                          {c.status === 'disetujui' ? '+20 poin' : 'Ditolak'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Disclosure>
              )}
            </section>

            {/* Kanan: Rute Milk-Run & Rekonsiliasi Berat */}
            <section className="space-y-4 lg:col-span-7">
              <div className="card space-y-4 p-4">
                <div>
                  <h2 className="font-heading text-h2 text-deep">Rute Jemput B3 (Milk-Run)</h2>
                  <p className="text-[12.5px] text-ink-2">
                    Jalur pengambilan gabungan antar apotek &amp; kampus langsung ke pengelola limbah B3 berizin.
                  </p>
                </div>

                {/* Peta Interaktif Rute Jemput B3 (pin + garis jalur) */}
                <MilkRunRouteMap
                  clusters={clusters}
                  selectedClusterId={selectedClusterId}
                  onSelectClusterId={setSelectedClusterId}
                  onScheduleCluster={(clusterId) => {
                    const cls = clusters.find((c) => c.id === clusterId);
                    scheduleClusterPickup(clusterId);
                    showToast(`Rute B3 dijadwalkan: ${cls?.name ?? 'Klaster'}`);
                  }}
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {clusters.map((cls) => {
                    const extraReady = sealedBags.filter((b) => b.cluster === cls.name && b.stage !== 'selesai').length;
                    const displayReady = cls.readyPointsCount + (extraReady > 0 ? 1 : 0);
                    const isPicked = selectedClusterId === cls.id;
                    return (
                      <div
                        key={cls.id}
                        className={cx(
                          'flex flex-col justify-between rounded-input border bg-surface p-3.5 transition',
                          isPicked ? 'border-mid ring-1 ring-mid/35' : 'border-line',
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedClusterId(cls.id)}
                          className="text-left"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <p className="font-heading text-[13.5px] font-semibold text-deep">{cls.name}</p>
                            <span
                              className={cx(
                                'rounded-full px-2 py-0.5 text-[10.5px] font-semibold',
                                cls.status === 'terjadwal' ? 'bg-compC-bg text-ok' : 'bg-warn-bg text-warn',
                              )}
                            >
                              {cls.status === 'terjadwal' ? 'Terjadwal' : 'Siap'}
                            </span>
                          </div>
                          <p className="mt-1 text-[13px] font-semibold text-mid">{displayReady} titik siap</p>
                          {cls.manifestCode && (
                            <p className="mt-1 font-mono text-[11.5px] text-ink-2">{cls.manifestCode}</p>
                          )}
                        </button>
                        <Button
                          size="sm"
                          variant={cls.status === 'terjadwal' ? 'secondary' : 'primary'}
                          block
                          className="mt-3"
                          icon={<Truck size={14} />}
                          onClick={() => {
                            setSelectedClusterId(cls.id);
                            scheduleClusterPickup(cls.id);
                            showToast(`Rute B3 dijadwalkan: ${cls.name}`);
                          }}
                        >
                          Jadwalkan B3
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="card overflow-hidden">
                <div className="border-b border-line px-4 py-3.5">
                  <h2 className="font-heading text-h2 text-deep">Rekonsiliasi Berat Kantong</h2>
                  <p className="text-[12.5px] text-ink-2">Toleransi Cocok: ±0,1 kg</p>
                </div>

                <div className="table-scroll">
                  <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
                    <caption className="sr-only">Tabel manifest dan rekonsiliasi berat</caption>
                    <thead>
                      <tr className="border-b border-line bg-tint/60 text-[12px] font-semibold text-deep">
                        <th scope="col" className="px-4 py-3">Segel</th>
                        <th scope="col" className="px-3 py-3">Lokasi</th>
                        <th scope="col" className="px-3 py-3">Lokasi (kg)</th>
                        <th scope="col" className="px-3 py-3">Timbang Ulang B3</th>
                        <th scope="col" className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/70">
                      {sealedBags.slice(0, 10).map((bag) => {
                        const status = getReconcileStatus(bag);
                        const val =
                          reweighInputs[bag.id] ??
                          (bag.reweighKg !== null ? String(bag.reweighKg) : String(bag.locationWeightKg));

                        return (
                          <tr key={bag.id} className={cx(bag.isUser && 'bg-tint/35')}>
                            <td className="px-4 py-3 font-mono font-semibold text-deep">{bag.sealNumber}</td>
                            <td className="px-3 py-3 text-ink-2">{bag.pointName}</td>
                            <td className="px-3 py-3 font-semibold text-deep">{fmtKg(bag.locationWeightKg, 1)}</td>
                            <td className="px-3 py-3">
                              <div className="flex items-center gap-1.5">
                                <label htmlFor={`reweigh-${bag.id}`} className="sr-only">
                                  Timbang ulang {bag.sealNumber}
                                </label>
                                <input
                                  id={`reweigh-${bag.id}`}
                                  type="text"
                                  inputMode="decimal"
                                  value={val}
                                  onChange={(e) => setReweighInputs((prev) => ({ ...prev, [bag.id]: e.target.value }))}
                                  className="min-h-[38px] w-20 rounded-input border border-line bg-white px-2.5 text-[13px] font-semibold text-deep focus:border-mid focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveReweigh(bag.id, bag.locationWeightKg, bag.sealNumber)}
                                  className="min-h-[38px] rounded-input bg-mid px-3 text-[12px] font-semibold text-white hover:bg-mid-dark"
                                >
                                  Simpan
                                </button>
                              </div>
                            </td>
                            <td className="px-4 py-3">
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
                                {status === 'cocok' ? 'Cocok' : status === 'selisih' ? 'Selisih' : 'Menunggu'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ==================== TAB 2: TABEL ATURAN ATC ==================== */}
        {tab === 'atc' && (
          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
              <div>
                <h2 className="font-heading text-h2 text-deep">Tabel Aturan ATC</h2>
                <p className="mt-0.5 text-[12.5px] font-medium text-mid">
                  AI hanya membantu membaca kemasan; keputusan mengikuti tabel ini.
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
                <label htmlFor="atc-search" className="sr-only">
                  Cari zat aktif atau kode ATC
                </label>
                <input
                  id="atc-search"
                  type="search"
                  value={atcQuery}
                  onChange={(e) => setAtcQuery(e.target.value)}
                  placeholder="Cari zat aktif atau kode ATC…"
                  className="input pl-9"
                />
              </div>
            </div>

            <div className="table-scroll">
              <table className="w-full min-w-[620px] border-collapse text-left text-[13px]">
                <caption className="sr-only">Tabel aturan ATC SISA</caption>
                <thead>
                  <tr className="border-b border-line bg-tint/60 text-[12px] font-semibold text-deep">
                    <th scope="col" className="px-4 py-3">Zat Aktif</th>
                    <th scope="col" className="px-3 py-3">Kode ATC</th>
                    <th scope="col" className="px-3 py-3">Risiko</th>
                    <th scope="col" className="px-4 py-3">Kompartemen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {filteredAtc.map((row) => {
                    const comp = COMPARTMENTS[row.compartment];
                    return (
                      <tr key={`${row.atcCode}-${row.activeIngredient}`} className="hover:bg-surface">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-deep">{row.activeIngredient}</p>
                          <p className="text-[12px] text-ink-2">{row.exampleTrade}</p>
                        </td>
                        <td className="px-3 py-3 font-mono font-bold text-mid">{row.atcCode}</td>
                        <td className="px-3 py-3">
                          <span
                            className={cx(
                              'rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold',
                              row.risk === 'Tinggi'
                                ? 'bg-compA-bg text-compA'
                                : row.risk === 'Sedang'
                                  ? 'bg-warn-bg text-warn'
                                  : row.risk === 'Non-B3'
                                    ? 'bg-compC-bg text-ok'
                                    : 'bg-tint text-mid',
                            )}
                          >
                            {row.risk}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className="inline-flex rounded-full px-2.5 py-0.5 text-[11.5px] font-bold text-white"
                            style={{ backgroundColor: comp.color }}
                          >
                            Kompartemen {row.compartment}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* ==================== TAB 3: AUDIT LIVING LAB ==================== */}
        {tab === 'livinglab' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-mid/30 bg-tint/60 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <FlaskConical size={18} className="shrink-0 text-mid" aria-hidden="true" />
                <p className="text-[13px] font-semibold text-deep">
                  Khusus fase living lab kampus · Target ketepatan pemilahan ≥ 80%
                </p>
              </div>
              <span className="rounded-full bg-compC-bg px-3 py-1 text-[12px] font-bold text-ok">
                Terakhir: {livingLabAudits[livingLabAudits.length - 1]?.accuracyPct ?? 0}%
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <form onSubmit={handleAddAudit} className="card space-y-3.5 p-4 lg:col-span-4">
                <h2 className="font-heading text-h2 text-deep">Input Audit Sampel</h2>
                <div>
                  <label htmlFor="audit-point" className="mb-1 block text-[13px] font-medium text-deep">
                    Titik kampus
                  </label>
                  <select id="audit-point" value={auditPoint} onChange={(e) => setAuditPoint(e.target.value)} className="input">
                    <option value="Klinik Kampus UI (#00413)">Klinik Kampus UI (#00413)</option>
                    <option value="Apotek Pendidikan Farmasi UI (#00418)">Apotek Pendidikan Farmasi UI (#00418)</option>
                    <option value="Kantin & Koperasi Kampus UI (#00421)">Kantin &amp; Koperasi Kampus UI (#00421)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="audit-ok" className="mb-1 block text-[13px] font-medium text-deep">
                      Benar
                    </label>
                    <input
                      id="audit-ok"
                      type="number"
                      min={0}
                      required
                      value={auditCorrect}
                      onChange={(e) => setAuditCorrect(e.target.value)}
                      className="input"
                    />
                  </div>
                  <div>
                    <label htmlFor="audit-wrong" className="mb-1 block text-[13px] font-medium text-deep">
                      Salah
                    </label>
                    <input
                      id="audit-wrong"
                      type="number"
                      min={0}
                      required
                      value={auditWrong}
                      onChange={(e) => setAuditWrong(e.target.value)}
                      className="input"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="audit-note" className="mb-1 block text-[13px] font-medium text-deep">
                    Catatan (opsional)
                  </label>
                  <input
                    id="audit-note"
                    type="text"
                    value={auditNotes}
                    onChange={(e) => setAuditNotes(e.target.value)}
                    placeholder="Contoh: Label warna diperbesar"
                    className="input"
                  />
                </div>

                <Button type="submit" variant="gradient" block icon={<ClipboardCheck size={16} />}>
                  Simpan Audit
                </Button>
              </form>

              <div className="space-y-4 lg:col-span-8">
                <div className="card space-y-3 p-4">
                  <h2 className="font-heading text-h2 text-deep">Grafik Ketepatan Pemilahan (%)</h2>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={livingLabAudits} margin={{ top: 16, right: 16, left: -12, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#D4E3E7" />
                        <XAxis dataKey="weekLabel" tick={{ fontSize: 12, fill: '#4D616B' }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#4D616B' }} unit="%" />
                        <Tooltip
                          formatter={(val: number) => [`${val}%`, 'Ketepatan']}
                          contentStyle={{ borderRadius: 10, borderColor: '#D4E3E7', fontSize: 12 }}
                        />
                        <ReferenceLine
                          y={80}
                          stroke="#C2544B"
                          strokeDasharray="6 4"
                          strokeWidth={2}
                          label={{ value: 'Target 80%', position: 'insideTopRight', fill: '#C2544B', fontSize: 11, fontWeight: 700 }}
                        />
                        <Bar dataKey="accuracyPct" radius={[8, 8, 0, 0]} maxBarSize={52}>
                          {livingLabAudits.map((entry) => (
                            <Cell key={entry.id} fill={entry.accuracyPct >= 80 ? '#16697A' : '#C98A1B'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <Disclosure title="Rincian riwayat audit" badge={`${livingLabAudits.length} pekan`}>
                  <div className="table-scroll">
                    <table className="w-full min-w-[440px] border-collapse text-left text-[13px]">
                      <caption className="sr-only">Riwayat audit sampel</caption>
                      <thead>
                        <tr className="border-b border-line text-[12px] text-ink-2">
                          <th scope="col" className="py-2 pr-3">Periode</th>
                          <th scope="col" className="px-3 py-2">Titik</th>
                          <th scope="col" className="px-3 py-2">Benar / Salah</th>
                          <th scope="col" className="py-2 pl-3 text-right">Ketepatan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line/60">
                        {livingLabAudits.map((a) => (
                          <tr key={a.id}>
                            <td className="py-2.5 pr-3 font-semibold text-deep">{a.weekLabel}</td>
                            <td className="px-3 py-2.5 text-ink-2">{a.pointName}</td>
                            <td className="px-3 py-2.5">
                              <b className="text-ok">{a.correctItems}</b> / <b className="text-compA">{a.wrongItems}</b>
                            </td>
                            <td className="py-2.5 pl-3 text-right font-bold text-deep">{a.accuracyPct}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Disclosure>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 4: SINYAL DINI BPOM / DINKES ==================== */}
        {tab === 'sinyal' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {['Semua', ...BASE_EARLY_SIGNALS_BY_DISTRICT.map((d) => d.kecamatan)].map((kec) => (
                  <button
                    key={kec}
                    type="button"
                    onClick={() => setDistrictFilter(kec)}
                    aria-pressed={districtFilter === kec}
                    className={cx('chip', districtFilter === kec ? 'chip-on' : 'chip-off')}
                  >
                    {kec}
                  </button>
                ))}
              </div>
              <span className="rounded-full bg-deep px-3 py-1 text-[11.5px] font-semibold text-light">
                Read-only · Anonim
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <div className="card space-y-3 p-4">
                  <h2 className="font-heading text-h2 text-deep">Proporsi Antibiotik per Kecamatan (%)</h2>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={districtSignals} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#D4E3E7" />
                        <XAxis dataKey="kecamatan" tick={{ fontSize: 12, fill: '#4D616B' }} />
                        <YAxis domain={[0, 60]} tick={{ fontSize: 12, fill: '#4D616B' }} unit="%" />
                        <Tooltip
                          formatter={(val: number) => [`${val}%`, 'Antibiotik']}
                          contentStyle={{ borderRadius: 10, borderColor: '#D4E3E7', fontSize: 12 }}
                        />
                        <Bar dataKey="antibioticSharePct" fill="#C2544B" radius={[8, 8, 0, 0]} maxBarSize={48} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <Disclosure title="Detail obat dominan per kecamatan" badge={`${districtSignals.length} wilayah`}>
                  <div className="table-scroll">
                    <table className="w-full min-w-[440px] border-collapse text-left text-[13px]">
                      <caption className="sr-only">Agregat anonim per kecamatan</caption>
                      <thead>
                        <tr className="border-b border-line text-[12px] text-ink-2">
                          <th scope="col" className="py-2 pr-3">Kecamatan</th>
                          <th scope="col" className="px-3 py-2">Antibiotik</th>
                          <th scope="col" className="py-2 pl-3">Obat Dominan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line/60">
                        {districtSignals.map((d) => (
                          <tr key={d.kecamatan}>
                            <td className="py-2.5 pr-3 font-semibold text-deep">{d.kecamatan}</td>
                            <td className="px-3 py-2.5 font-bold text-compA">{d.antibioticSharePct}%</td>
                            <td className="py-2.5 pl-3 text-ink-2">
                              {d.dominantDrug}{' '}
                              <span className="font-mono text-[11px] font-semibold text-mid">({d.dominantAtc})</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Disclosure>
              </div>

              <div className="card space-y-3 p-4 lg:col-span-5">
                <h2 className="font-heading text-h2 text-deep">Alasan Pembuangan (Anonim)</h2>
                <div className="space-y-3 pt-1">
                  {reasonChartData.map((item) => {
                    const maxVal = Math.max(1, reasonChartData[0]?.total ?? 1);
                    const widthPct = Math.round((item.total / maxVal) * 100);
                    return (
                      <div key={item.reason} className="space-y-1">
                        <div className="flex justify-between text-[13px]">
                          <span className="font-medium text-deep">{item.reason}</span>
                          <span className="font-semibold text-mid">{item.total}</span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-surface">
                          <div className="h-full rounded-full bg-mid transition-all" style={{ width: `${widthPct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modal Tolak Klaim */}
      <ModalDialog
        open={Boolean(rejectTarget)}
        title="Tolak Klaim Foto"
        subtitle={rejectTarget ? `${rejectTarget.aiDetectedDrug} · ${rejectTarget.accountName}` : undefined}
        onClose={() => setRejectTarget(null)}
      >
        <div className="space-y-3">
          <fieldset className="space-y-2">
            <legend className="text-[13px] font-semibold text-deep">Pilih alasan penolakan:</legend>
            {REJECTION_REASONS.map((r) => (
              <label key={r} className="flex cursor-pointer items-center gap-2.5 rounded-input border border-line bg-surface p-3 text-[13px] text-ink">
                <input
                  type="radio"
                  name="reject-reason"
                  checked={rejectReason === r}
                  onChange={() => setRejectReason(r)}
                  className="h-4 w-4 accent-compA"
                />
                <span>{r}</span>
              </label>
            ))}
          </fieldset>

          <div className="grid grid-cols-2 gap-2.5">
            <Button variant="secondary" size="sm" onClick={() => setRejectTarget(null)}>
              Batal
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                if (!rejectTarget) return;
                rejectClaim(rejectTarget.id, rejectReason);
                setRejectTarget(null);
                showToast('Klaim foto ditolak', 'warn');
              }}
            >
              Tolak
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
