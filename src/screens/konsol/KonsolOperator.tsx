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
  Activity,
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  FlaskConical,
  LogOut,
  QrCode,
  Recycle,
  Scale,
  Search,
  ShieldCheck,
  TableProperties,
  Truck,
  X,
} from 'lucide-react';
import { DemoBanner } from '../../components/DemoBanner';
import { Logo } from '../../components/Logo';
import { RoleSwitch } from '../../components/Screen';
import { Button } from '../../components/Button';
import { ModalDialog } from '../../components/ModalDialog';
import KonsolLoginGate from './KonsolLoginGate';
import { ATC_RULE_TABLE } from '../../data/atcRules';
import {
  BASE_DISPOSAL_REASON_COUNTS,
  BASE_EARLY_SIGNALS_BY_DISTRICT,
  getReconcileStatus,
} from '../../data/seedData';
import { COMPARTMENTS, DISPOSAL_REASONS, type DisposalReason, type PointClaim } from '../../types';
import { cx, fmtDateShort, fmtKg, parseDecimalInput } from '../../lib/format';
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

  // Otomatis arahkan Akses Baca Dinkes/BPOM ke tab Sinyal Dini saat login
  useEffect(() => {
    if (konsolSession?.role === 'regulator') {
      setTab('sinyal');
    } else if (konsolSession?.role === 'verifikator') {
      setTab('operasional');
    }
  }, [konsolSession?.role]);

  // State verifikasi foto
  const [checkedPointVisible, setCheckedPointVisible] = useState<Record<string, boolean>>({});
  const [rejectTarget, setRejectTarget] = useState<PointClaim | null>(null);
  const [rejectReason, setRejectReason] = useState(REJECTION_REASONS[0]);

  // State input berat timbang ulang per bag ID
  const [reweighInputs, setReweighInputs] = useState<Record<string, string>>({});

  // State form Audit Sampel Living Lab
  const [auditPoint, setAuditPoint] = useState('Klinik Kampus UI (#00413)');
  const [auditCorrect, setAuditCorrect] = useState('46');
  const [auditWrong, setAuditWrong] = useState('6');
  const [auditNotes, setAuditNotes] = useState('');

  // State filter Dasbor Sinyal Dini (akses baca BPOM/Dinkes)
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

  // Agregat sinyal dini anonim (base data + klaim warga baru di sesi demo)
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
      if (c.isUser && c.reason) {
        counts[c.reason] = (counts[c.reason] ?? 0) + 1;
      }
    }
    return DISPOSAL_REASONS.map((r) => ({ reason: r, total: counts[r] })).sort((a, b) => b.total - a.total);
  }, [claims]);

  const handleSaveReweigh = (bagId: string, fallbackWeight: number, sealNo: string) => {
    const raw = reweighInputs[bagId] ?? String(fallbackWeight);
    const val = parseDecimalInput(raw);
    if (!Number.isFinite(val) || val <= 0) {
      showToast('Masukkan berat timbang ulang yang valid (kg)', 'warn');
      return;
    }
    recordBagReweigh(bagId, val);
    const diff = Math.abs(fallbackWeight - val);
    showToast(
      diff <= 0.1 + 1e-9
        ? `Timbang ulang ${sealNo} (${fmtKg(val, 1)}) tersimpan · Status: Cocok`
        : `Timbang ulang ${sealNo} (${fmtKg(val, 1)}) tersimpan · Status: Selisih`,
      diff <= 0.1 + 1e-9 ? 'ok' : 'warn',
    );
  };

  const handleAddAudit = (e: FormEvent) => {
    e.preventDefault();
    const okNum = Math.max(0, Number(auditCorrect) || 0);
    const badNum = Math.max(0, Number(auditWrong) || 0);
    if (okNum + badNum === 0) {
      showToast('Isi minimal 1 item sampel audit fisik', 'warn');
      return;
    }
    addLivingLabAudit({
      pointName: auditPoint,
      correctItems: okNum,
      wrongItems: badNum,
      notes: auditNotes,
    });
    const pct = Math.round((okNum / (okNum + badNum)) * 100);
    setAuditNotes('');
    showToast(`Audit sampel living lab tersimpan · Ketepatan ${pct}%`);
  };

  if (!konsolSession) {
    return <KonsolLoginGate />;
  }

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <DemoBanner wide />

      {/* Header Konsol */}
      <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Logo size={40} />
            <div className="min-w-0">
              <h1 className="truncate font-heading text-[17px] font-bold text-deep sm:text-[19px]">
                Konsol Operator &amp; Verifikator Farmasi SISA
              </h1>
              <p className="truncate text-[12px] text-ink-2">
                {konsolSession.name} · {konsolSession.organization}{' '}
                {konsolSession.role === 'regulator' ? '(Akses Baca Read-Only)' : '(Verifikator)'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/pbf"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-deep px-3.5 text-[12px] font-semibold text-white transition hover:bg-mid-dark"
            >
              <Building2 size={15} className="text-light" aria-hidden="true" />
              Portal PBF
            </Link>
            <button
              type="button"
              onClick={() => {
                logoutKonsol();
                showToast('Keluar dari sesi Konsol Operator');
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line bg-card px-3.5 text-[12px] font-semibold text-ink-2 transition hover:bg-tint"
            >
              <LogOut size={15} aria-hidden="true" />
              Keluar
            </button>
            <RoleSwitch label="Ganti peran" />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 px-4 py-5 sm:px-6">
        {/* KPI Strip Utama */}
        <section aria-label="Metrik operasional utama" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="card p-4">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-ink-2">Antrean verifikasi foto</span>
              <ClipboardCheck size={17} className="text-mid" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-heading text-kpi text-deep">{pendingClaims.length}</p>
            <p className="mt-0.5 text-[11px] text-ink-2">Target verifikasi maks. 1×24 jam</p>
          </div>

          <div className="card p-4">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-ink-2">Kemasan sekunder didaur ulang (kg)</span>
              <Recycle size={17} className="text-ok" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-heading text-kpi text-ok">{fmtKg(compartmentKg.C, 1)}</p>
            <p className="mt-0.5 text-[11px] text-ink-2">Kompartemen C (dus &amp; brosur kertas)</p>
          </div>

          <div className="card p-4">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-ink-2">Status rute jemput B3</span>
              <Truck size={17} className="text-mid" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-heading text-[17px] font-bold leading-7 text-deep sm:text-[19px]">
              {scheduledClusterCount} terjadwal · {readyClusterCount} siap
            </p>
            <p className="mt-0.5 text-[11px] text-ink-2">Orkestrasi rute gabungan (milk-run)</p>
          </div>

          <div className="card p-4">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-ink-2">Rekonsiliasi berat (% cocok)</span>
              <Scale size={17} className="text-mid-2" aria-hidden="true" />
            </div>
            <p className="mt-1.5 font-heading text-kpi text-mid">{reconcileStats.matchRatePct}%</p>
            <p className="mt-0.5 text-[11px] text-ink-2">
              {reconcileStats.matched} cocok · {reconcileStats.mismatched} selisih · {reconcileStats.pending} menunggu
            </p>
          </div>
        </section>

        {/* Tab Navigasi Konsol — rapi 2×2 di ponsel, horizontal di desktop */}
        <nav aria-label="Modul Konsol Operator" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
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
                  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-btn border px-3 text-[12px] font-semibold transition sm:justify-start sm:px-3.5 sm:text-[13px]',
                  active
                    ? 'border-deep bg-deep text-white shadow-card'
                    : 'border-line bg-card text-deep hover:bg-tint',
                )}
              >
                <Icon size={15} className={active ? 'text-light' : 'text-mid'} aria-hidden="true" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Peringatan mode baca saja bila login sebagai Akses Baca Dinkes/BPOM */}
        {konsolSession.role === 'regulator' && tab !== 'sinyal' && (
          <div className="flex items-center justify-between gap-3 rounded-card border border-mid/35 bg-tint/75 px-4 py-2.5 text-[12px] text-deep">
            <span>
              <b>Mode Akses Baca (Dinkes/BPOM):</b> Anda sedang meninjau data operasional. Fokus utama regulator ada di
              tab <b>Sinyal Dini BPOM</b>.
            </span>
            <button
              type="button"
              onClick={() => setTab('sinyal')}
              className="shrink-0 rounded-btn bg-deep px-3 py-1.5 text-[11px] font-semibold text-white"
            >
              Ke Sinyal Dini
            </button>
          </div>
        )}

        {/* ==================== TAB 1: VERIFIKASI FOTO & RUTE B3 ==================== */}
        {tab === 'operasional' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Kolom Kiri: Antrean Verifikasi Foto Poin SISA */}
            <section className="space-y-3 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-heading text-h2 text-deep">Antrean Verifikasi Foto Poin SISA</h2>
                  <p className="text-[12px] text-ink-2">
                    AI OCR membantu membaca kemasan; keputusan mengikuti tabel aturan ATC.
                  </p>
                </div>
                <span className="rounded-full bg-tint px-2.5 py-1 text-[11px] font-semibold text-mid">
                  {pendingClaims.length} menunggu
                </span>
              </div>

              {pendingClaims.length === 0 ? (
                <div className="card p-5 text-center text-small text-ink-2">
                  Seluruh antrean verifikasi foto telah diproses. Klaim baru dari <b>Web Warga → Mode Berpoin</b> akan
                  langsung muncul di sini.
                </div>
              ) : (
                pendingClaims.map((claim) => {
                  const visibleChecked = checkedPointVisible[claim.id] ?? claim.pointCodeVisible;
                  const comp = COMPARTMENTS[claim.recommendedCompartment];
                  const weeklySafe = claim.weeklyClaimCountAtSubmit === 0;
                  return (
                    <article
                      key={claim.id}
                      className={cx(
                        'card space-y-3 p-4',
                        claim.isUser && 'border-mid/60 ring-2 ring-mid/20',
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-input border border-line bg-white">
                          <img
                            src={claim.photoUrl}
                            alt={claim.photoLabel}
                            className="h-full w-full object-contain p-1"
                          />
                          <span className="absolute bottom-0.5 left-0.5 rounded bg-deep/90 px-1 py-0.5 font-mono text-[9px] font-bold text-light">
                            {claim.pointCode}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {claim.isUser && (
                              <span className="rounded-full bg-mid px-2 py-0.5 text-[10px] font-bold text-white">
                                Baru dari Web Warga
                              </span>
                            )}
                            <span className="rounded-full bg-tint px-2 py-0.5 font-mono text-[10px] font-semibold text-deep">
                              {claim.pointCode} · {claim.pointName}
                            </span>
                          </div>
                          <p className="mt-1 font-heading text-[14px] font-semibold text-deep">
                            {claim.aiDetectedDrug}
                          </p>
                          <p className="text-[12px] text-ink-2">
                            Bantuan AI OCR: Zat aktif <b className="text-ink">{claim.aiActiveIngredient}</b>
                          </p>
                          <p className="mt-1 text-[11px] text-ink-2">
                            Akun: {claim.accountName} · {fmtDateShort(claim.submittedAt)}
                            {claim.reason ? ` · Alasan: ${claim.reason}` : ''}
                          </p>
                        </div>
                      </div>

                      {/* Keputusan Tabel Aturan ATC */}
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 rounded-input border px-3 py-2 text-[12px]"
                        style={{ borderColor: `${comp.color}40`, backgroundColor: comp.softBg }}
                      >
                        <span>
                          Kode ATC: <b className="font-mono text-deep">{claim.atcCode}</b> · Risiko{' '}
                          <b style={{ color: comp.color }}>{claim.riskLevel}</b>
                        </span>
                        <span
                          className="rounded-full px-2 py-0.5 text-[11px] font-bold text-white"
                          style={{ backgroundColor: comp.color }}
                        >
                          Kompartemen {claim.recommendedCompartment}
                        </span>
                      </div>

                      {/* Checklist Anti-Fraud */}
                      <div className="grid grid-cols-1 gap-2 rounded-input bg-surface p-2.5 text-[12px] sm:grid-cols-2">
                        <label className="flex cursor-pointer items-center gap-2 font-medium text-deep">
                          <input
                            type="checkbox"
                            checked={visibleChecked}
                            onChange={(e) =>
                              setCheckedPointVisible((prev) => ({ ...prev, [claim.id]: e.target.checked }))
                            }
                            className="h-4 w-4 accent-mid"
                          />
                          <span>
                            Kode titik terlihat{' '}
                            <b className={visibleChecked ? 'text-ok' : 'text-compA'}>{visibleChecked ? '✓' : '✗'}</b>
                          </span>
                        </label>
                        <div className="flex items-center gap-1.5">
                          <QrCode size={14} className={weeklySafe ? 'text-ok' : 'text-compA'} aria-hidden="true" />
                          <span>
                            Klaim minggu ini:{' '}
                            <b className={weeklySafe ? 'text-ok' : 'text-compA'}>
                              {claim.weeklyClaimCountAtSubmit}/1 {weeklySafe ? '(Aman)' : '(Melebihi)'}
                            </b>
                          </span>
                        </div>
                      </div>

                      {/* Tombol Aksi Verifikator */}
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          size="sm"
                          variant="primary"
                          disabled={!visibleChecked}
                          icon={<Check size={15} />}
                          onClick={() => {
                            approveClaim(claim.id);
                            showToast(`Disetujui! +20 Poin SISA masuk ke ${claim.accountName}`);
                          }}
                        >
                          Setujui (+20 poin)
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

              {/* Riwayat Verifikasi Terakhir */}
              {reviewedClaims.length > 0 && (
                <div className="card p-3.5">
                  <h3 className="text-[13px] font-semibold text-deep">Terverifikasi terakhir</h3>
                  <ul className="mt-2 divide-y divide-line/70 text-[12px]">
                    {reviewedClaims.map((c) => (
                      <li key={c.id} className="flex items-center justify-between gap-2 py-2">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-deep">
                            {c.aiDetectedDrug} ({c.atcCode})
                          </p>
                          <p className="truncate text-[11px] text-ink-2">
                            {c.accountName} · {c.pointCode}
                          </p>
                        </div>
                        <span
                          className={cx(
                            'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                            c.status === 'disetujui' ? 'bg-compC-bg text-ok' : 'bg-compA-bg text-compA',
                          )}
                        >
                          {c.status === 'disetujui' ? 'Disetujui +20' : 'Ditolak'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* Kolom Kanan: Orkestrasi Rute Milk-Run & Rekonsiliasi Berat */}
            <section className="space-y-4 lg:col-span-7">
              {/* Klaster Rute Dinamis */}
              <div className="card space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-heading text-h2 text-deep">Orkestrasi Rute Dinamis (Milk-Run B3)</h2>
                    <p className="text-[12px] text-ink-2">
                      Penjemputan gabungan lintas titik oleh pengelola B3 berizin (SISA tidak memegang/mengangkut B3).
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {clusters.map((cls) => {
                    const extraReady = sealedBags.filter(
                      (b) => b.cluster === cls.name && b.stage !== 'selesai',
                    ).length;
                    const displayReady = cls.readyPointsCount + (extraReady > 0 ? 1 : 0);
                    return (
                      <div key={cls.id} className="flex flex-col justify-between rounded-input border border-line bg-surface p-3">
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <p className="font-heading text-[13px] font-semibold text-deep">{cls.name}</p>
                            <span
                              className={cx(
                                'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                                cls.status === 'terjadwal'
                                  ? 'bg-compC-bg text-ok'
                                  : 'bg-warn-bg text-warn',
                              )}
                            >
                              {cls.status === 'terjadwal' ? 'Terjadwal' : 'Siap'}
                            </span>
                          </div>
                          <p className="mt-1 text-[12px] font-semibold text-mid">
                            {cls.name}: {displayReady} titik siap
                          </p>
                          <p className="mt-0.5 text-[11px] text-ink-2">{cls.vendorName}</p>
                          {cls.manifestCode && (
                            <p className="mt-1 font-mono text-[11px] font-semibold text-deep">
                              Manifest: {cls.manifestCode}
                            </p>
                          )}
                        </div>
                        <Button
                          size="sm"
                          variant={cls.status === 'terjadwal' ? 'secondary' : 'primary'}
                          block
                          className="mt-3"
                          icon={<Truck size={14} />}
                          onClick={() => {
                            scheduleClusterPickup(cls.id);
                            showToast(`Rute jemput B3 dijadwalkan untuk ${cls.name}`);
                          }}
                        >
                          {cls.status === 'terjadwal' ? 'Perbarui jadwal B3' : 'Jadwalkan jemput B3'}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Tabel Manifest & Rekonsiliasi Berat */}
              <div className="card overflow-hidden">
                <div className="border-b border-line px-4 py-3">
                  <h2 className="font-heading text-h2 text-deep">Manifest &amp; Rekonsiliasi Berat Kantong</h2>
                  <p className="text-[12px] text-ink-2">
                    Bandingkan berat di lokasi dengan berat timbang ulang pengelola B3/daur ulang (toleransi Cocok:
                    ±0,1 kg).
                  </p>
                </div>

                <div className="table-scroll">
                  <table className="w-full min-w-[640px] border-collapse text-left text-[12px]">
                    <caption className="sr-only">Tabel manifest dan rekonsiliasi berat kantong bersegel</caption>
                    <thead>
                      <tr className="border-b border-line bg-tint/70 text-[11px] font-semibold text-deep">
                        <th scope="col" className="px-3.5 py-2.5">Nomor Segel</th>
                        <th scope="col" className="px-3 py-2.5">Lokasi</th>
                        <th scope="col" className="px-2.5 py-2.5">Komp.</th>
                        <th scope="col" className="px-3 py-2.5">Berat Lokasi</th>
                        <th scope="col" className="px-3 py-2.5">Timbang Ulang B3 (kg)</th>
                        <th scope="col" className="px-3 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/70">
                      {sealedBags.slice(0, 10).map((bag) => {
                        const status = getReconcileStatus(bag);
                        const comp = COMPARTMENTS[bag.compartment];
                        const val =
                          reweighInputs[bag.id] ??
                          (bag.reweighKg !== null ? String(bag.reweighKg) : String(bag.locationWeightKg));

                        return (
                          <tr key={bag.id} className={cx(bag.isUser && 'bg-tint/40')}>
                            <td className="px-3.5 py-2.5 font-mono font-semibold text-deep">
                              <div>{bag.sealNumber}</div>
                              {bag.isUser && (
                                <span className="inline-block rounded bg-mid px-1.5 py-0.5 font-sans text-[9px] font-bold text-white">
                                  Baru dari Lokasi
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="font-medium text-deep">{bag.pointName}</div>
                              <div className="text-[11px] text-ink-2">{bag.manifestCode ?? 'Menunggu manifest'}</div>
                            </td>
                            <td className="px-2.5 py-2.5">
                              <span
                                className="inline-grid h-6 w-6 place-items-center rounded-full font-heading text-[11px] font-bold text-white"
                                style={{ backgroundColor: comp.color }}
                              >
                                {bag.compartment}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 font-semibold text-deep">
                              {fmtKg(bag.locationWeightKg, 1)}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-1.5">
                                <label htmlFor={`reweigh-${bag.id}`} className="sr-only">
                                  Berat timbang ulang untuk {bag.sealNumber}
                                </label>
                                <input
                                  id={`reweigh-${bag.id}`}
                                  type="text"
                                  inputMode="decimal"
                                  value={val}
                                  onChange={(e) =>
                                    setReweighInputs((prev) => ({ ...prev, [bag.id]: e.target.value }))
                                  }
                                  className="min-h-[38px] w-20 rounded-input border border-line bg-white px-2 text-[13px] font-semibold text-deep focus:border-mid focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveReweigh(bag.id, bag.locationWeightKg, bag.sealNumber)}
                                  className="min-h-[38px] rounded-input bg-mid px-2.5 text-[11px] font-semibold text-white transition hover:bg-mid-dark"
                                >
                                  Simpan
                                </button>
                              </div>
                            </td>
                            <td className="px-3 py-2.5">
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

        {/* ==================== TAB 2: TABEL ATURAN ATC YANG DAPAT DIAUDIT ==================== */}
        {tab === 'atc' && (
          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
              <div>
                <h2 className="font-heading text-h2 text-deep">Tabel Aturan ATC yang Dapat Diaudit</h2>
                <p className="mt-1 inline-flex items-center gap-1.5 rounded-input bg-tint px-2.5 py-1 text-[12px] font-semibold text-deep">
                  <ShieldCheck size={15} className="text-mid" aria-hidden="true" />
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
              <table className="w-full min-w-[680px] border-collapse text-left text-[13px]">
                <caption className="sr-only">Tabel klasifikasi zat aktif dan kode ATC ke kompartemen SISA</caption>
                <thead>
                  <tr className="border-b border-line bg-tint/70 text-[11px] font-semibold uppercase tracking-[0.3px] text-deep">
                    <th scope="col" className="px-4 py-2.5">Zat Aktif</th>
                    <th scope="col" className="px-3 py-2.5">Contoh Produk</th>
                    <th scope="col" className="px-3 py-2.5">Kode ATC</th>
                    <th scope="col" className="px-3 py-2.5">Golongan</th>
                    <th scope="col" className="px-3 py-2.5">Tingkat Risiko</th>
                    <th scope="col" className="px-4 py-2.5">Kompartemen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {filteredAtc.map((row) => {
                    const comp = COMPARTMENTS[row.compartment];
                    return (
                      <tr key={`${row.atcCode}-${row.activeIngredient}`} className="hover:bg-surface">
                        <td className="px-4 py-2.5 font-semibold text-deep">{row.activeIngredient}</td>
                        <td className="px-3 py-2.5 text-ink-2">{row.exampleTrade}</td>
                        <td className="px-3 py-2.5 font-mono font-bold text-mid">{row.atcCode}</td>
                        <td className="px-3 py-2.5 text-ink-2">{row.atcGroup}</td>
                        <td className="px-3 py-2.5">
                          <span
                            className={cx(
                              'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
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
                        <td className="px-4 py-2.5">
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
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

        {/* ==================== TAB 3: AUDIT SAMPEL LIVING LAB ==================== */}
        {tab === 'livinglab' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-mid/35 bg-tint/70 px-4 py-3">
              <div className="flex items-start gap-2.5">
                <FlaskConical size={20} className="mt-0.5 shrink-0 text-mid" aria-hidden="true" />
                <div>
                  <span className="inline-block rounded-full bg-deep px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.5px] text-light">
                    Khusus fase living lab kampus
                  </span>
                  <p className="mt-1 text-[13px] font-medium text-deep">
                    Audit sampel fisik oleh tim farmasi SISA (dengan APD) hanya dilakukan pada 1–3 dropbox living lab
                    kampus (Jan–Jun 2027) untuk menguji ketepatan pemilahan warga ≥ 80% sebelum pilot komersial.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Form Hasil Sortir Sampel Fisik */}
              <form onSubmit={handleAddAudit} className="card space-y-3 p-4 lg:col-span-4">
                <h2 className="font-heading text-h2 text-deep">Catat Hasil Audit Sampel</h2>
                <div>
                  <label htmlFor="audit-point" className="mb-1 block text-[12px] font-semibold text-deep">
                    Titik living lab kampus
                  </label>
                  <select
                    id="audit-point"
                    value={auditPoint}
                    onChange={(e) => setAuditPoint(e.target.value)}
                    className="input"
                  >
                    <option value="Klinik Kampus UI (#00413)">Klinik Kampus UI (#00413)</option>
                    <option value="Apotek Pendidikan Farmasi UI (#00418)">Apotek Pendidikan Farmasi UI (#00418)</option>
                    <option value="Kantin & Koperasi Kampus UI (#00421)">Kantin &amp; Koperasi Kampus UI (#00421)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="audit-ok" className="mb-1 block text-[12px] font-semibold text-deep">
                      Item benar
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
                    <label htmlFor="audit-wrong" className="mb-1 block text-[12px] font-semibold text-deep">
                      Item salah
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
                  <label htmlFor="audit-note" className="mb-1 block text-[12px] font-semibold text-deep">
                    Catatan evaluasi label (opsional)
                  </label>
                  <input
                    id="audit-note"
                    type="text"
                    value={auditNotes}
                    onChange={(e) => setAuditNotes(e.target.value)}
                    placeholder="Contoh: Panduan warna diperbesar"
                    className="input"
                  />
                </div>

                <Button type="submit" variant="gradient" block icon={<ClipboardCheck size={16} />}>
                  Simpan Hasil Audit Sampel
                </Button>
              </form>

              {/* Grafik Ketepatan Pemilahan vs Target 80% */}
              <div className="card space-y-3 p-4 lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-heading text-h2 text-deep">Ketepatan Pemilahan Warga (%) vs Target 80%</h2>
                    <p className="text-[12px] text-ink-2">
                      Pilot komersial dilanjutkan bila ketepatan kompartemen mencapai minimal 80%.
                    </p>
                  </div>
                  <span className="rounded-full bg-compC-bg px-3 py-1 text-[12px] font-bold text-ok">
                    Terakhir: {livingLabAudits[livingLabAudits.length - 1]?.accuracyPct ?? 0}%
                  </span>
                </div>

                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={livingLabAudits} margin={{ top: 16, right: 16, left: -12, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#D4E3E7" />
                      <XAxis dataKey="weekLabel" tick={{ fontSize: 12, fill: '#4D616B' }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#4D616B' }} unit="%" />
                      <Tooltip
                        formatter={(val: number) => [`${val}%`, 'Ketepatan pemilahan']}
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

                <div className="table-scroll">
                  <table className="w-full min-w-[480px] border-collapse text-left text-[12px]">
                    <caption className="sr-only">Riwayat audit sampel fisik living lab</caption>
                    <thead>
                      <tr className="border-b border-line bg-tint/60 text-[11px] text-deep">
                        <th scope="col" className="px-3 py-2">Periode</th>
                        <th scope="col" className="px-3 py-2">Titik Kampus</th>
                        <th scope="col" className="px-3 py-2">Benar / Salah</th>
                        <th scope="col" className="px-3 py-2">Ketepatan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/60">
                      {livingLabAudits.map((a) => (
                        <tr key={a.id}>
                          <td className="px-3 py-2 font-semibold text-deep">{a.weekLabel}</td>
                          <td className="px-3 py-2 text-ink-2">{a.pointName}</td>
                          <td className="px-3 py-2">
                            <b className="text-ok">{a.correctItems}</b> / <b className="text-compA">{a.wrongItems}</b>
                          </td>
                          <td className="px-3 py-2">
                            <span
                              className={cx(
                                'rounded-full px-2 py-0.5 text-[11px] font-bold',
                                a.accuracyPct >= 80 ? 'bg-compC-bg text-ok' : 'bg-warn-bg text-warn',
                              )}
                            >
                              {a.accuracyPct}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 4: DASBOR SINYAL DINI (AKSES BACA BPOM / DINKES) ==================== */}
        {tab === 'sinyal' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-deep/20 bg-deep px-4 py-3 text-white">
              <div className="flex items-start gap-2.5">
                <Activity size={20} className="mt-0.5 shrink-0 text-light" aria-hidden="true" />
                <div>
                  <p className="font-heading text-[14px] font-semibold">
                    Dasbor Sinyal Dini · Akses Baca BPOM &amp; Dinas Kesehatan
                  </p>
                  <p className="text-[12px] text-white/80">
                    Data agregat anonim per kecamatan untuk deteksi pola obat sisa &amp; antibiotik. Tidak menampilkan
                    nama, alamat rumah, atau nomor telepon warga.
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-light">
                Read-only · Anonim
              </span>
            </div>

            {/* Filter Kecamatan */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] font-semibold text-deep">Filter kecamatan:</span>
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

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Agregat Per Kecamatan */}
              <div className="card space-y-3 p-4 lg:col-span-7">
                <h2 className="font-heading text-h2 text-deep">Proporsi Antibiotik &amp; Obat Dominan per Kecamatan</h2>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={districtSignals} margin={{ top: 10, right: 16, left: -12, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#D4E3E7" />
                      <XAxis dataKey="kecamatan" tick={{ fontSize: 12, fill: '#4D616B' }} />
                      <YAxis domain={[0, 60]} tick={{ fontSize: 12, fill: '#4D616B' }} unit="%" />
                      <Tooltip
                        formatter={(val: number) => [`${val}%`, 'Proporsi antibiotik']}
                        contentStyle={{ borderRadius: 10, borderColor: '#D4E3E7', fontSize: 12 }}
                      />
                      <Bar dataKey="antibioticSharePct" fill="#C2544B" radius={[8, 8, 0, 0]} maxBarSize={48} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="table-scroll">
                  <table className="w-full min-w-[460px] border-collapse text-left text-[12px]">
                    <caption className="sr-only">Agregat sinyal dini per kecamatan</caption>
                    <thead>
                      <tr className="border-b border-line bg-tint/60 text-[11px] text-deep">
                        <th scope="col" className="px-3 py-2">Kecamatan</th>
                        <th scope="col" className="px-3 py-2">Setoran Terverifikasi</th>
                        <th scope="col" className="px-3 py-2">Proporsi Antibiotik</th>
                        <th scope="col" className="px-3 py-2">Obat Dominan (ATC)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/60">
                      {districtSignals.map((d) => (
                        <tr key={d.kecamatan}>
                          <td className="px-3 py-2 font-semibold text-deep">{d.kecamatan}</td>
                          <td className="px-3 py-2 text-ink-2">{d.totalSubmissions} transaksi</td>
                          <td className="px-3 py-2 font-bold text-compA">{d.antibioticSharePct}%</td>
                          <td className="px-3 py-2">
                            {d.dominantDrug}{' '}
                            <span className="rounded bg-tint px-1.5 py-0.5 font-mono text-[10px] font-semibold text-mid">
                              {d.dominantAtc}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Alasan Pembuangan (dari isian opsional warga) */}
              <div className="card space-y-3 p-4 lg:col-span-5">
                <h2 className="font-heading text-h2 text-deep">Alasan Pembuangan Obat Sisa</h2>
                <p className="text-[12px] text-ink-2">
                  Berasal dari isian opsional anonim di Web Warga (otomatis bertambah saat demo setor).
                </p>
                <div className="space-y-2.5 pt-1">
                  {reasonChartData.map((item) => {
                    const maxVal = Math.max(1, reasonChartData[0]?.total ?? 1);
                    const widthPct = Math.round((item.total / maxVal) * 100);
                    return (
                      <div key={item.reason} className="space-y-1">
                        <div className="flex justify-between text-[12px]">
                          <span className="font-medium text-deep">{item.reason}</span>
                          <span className="font-semibold text-mid">{item.total} laporan</span>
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

      {/* Modal Tolak Klaim Foto */}
      <ModalDialog
        open={Boolean(rejectTarget)}
        title="Tolak Klaim Foto Poin SISA"
        subtitle={rejectTarget ? `${rejectTarget.aiDetectedDrug} · ${rejectTarget.accountName}` : undefined}
        onClose={() => setRejectTarget(null)}
      >
        <div className="space-y-3">
          <fieldset className="space-y-2">
            <legend className="text-[12px] font-semibold text-deep">Pilih alasan penolakan (anti-fraud):</legend>
            {REJECTION_REASONS.map((r) => (
              <label
                key={r}
                className="flex cursor-pointer items-center gap-2.5 rounded-input border border-line bg-surface p-2.5 text-[13px] text-ink"
              >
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

          <div className="grid grid-cols-2 gap-2.5 pt-1">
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
                showToast('Klaim foto ditolak & status diperbarui di Web Warga', 'warn');
              }}
            >
              Konfirmasi Tolak
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
