import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  Award,
  Camera,
  Check,
  CheckCircle2,
  Droplets,
  Gift,
  HeartPulse,
  HelpCircle,
  ImageUp,
  Lock,
  QrCode,
  Recycle,
  ShoppingBag,
  Sparkles,
  Stethoscope,
  Ticket,
  TriangleAlert,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { Sheet } from '../../components/Sheet';
import { OWN_PHARMACY } from '../../data/pharmacies';
import { cx, fmtDateShort, fmtTime } from '../../lib/format';
import { detectBarcodeFromCanvas } from '../../lib/packagingScanner';
import { useSisa } from '../../store/SisaContext';
import type { RedeemedVoucher } from '../../types';
import { DOSE_TIMES, WargaHeader, useWargaPlan } from './shared';

interface RewardCatalogItem {
  id: string;
  title: string;
  category: RedeemedVoucher['category'];
  desc: string;
  partner: string;
  cost: number;
  Icon: LucideIcon;
}

const REWARDS: RewardCatalogItem[] = [
  {
    id: 'pouch-pilah',
    title: 'Kantong Pilah Obat & Blister Rumah Tangga',
    category: 'Perlengkapan',
    desc: 'Wadah pilah khusus di rumah untuk memisahkan obat sisa/kedaluwarsa dan blister kosong dari sampah domestik.',
    partner: OWN_PHARMACY.name,
    cost: 15,
    Icon: ShoppingBag,
  },
  {
    id: 'konsultasi-apoteker',
    title: 'Konsultasi Farmasi & Cek Interaksi Obat',
    category: 'Layanan Farmasi',
    desc: 'Sesi tinjau obat keluarga & edukasi kepatuhan bersama apoteker mitra tanpa biaya.',
    partner: `${OWN_PHARMACY.name} (${OWN_PHARMACY.pharmacistShort})`,
    cost: 20,
    Icon: Stethoscope,
  },
  {
    id: 'bank-sampah',
    title: 'Konversi Tabungan Bank Sampah (Rp5.000)',
    category: 'Bank Sampah',
    desc: 'Nilai ekonomi sirkular atas kontribusi pemilahan dus sekunder & blister kosong di bank sampah mitra.',
    partner: 'Bank Sampah Mitra Uji Coba Depok',
    cost: 25,
    Icon: Recycle,
  },
  {
    id: 'skrining-tensi',
    title: 'Skrining Preventif (Cek Tekanan Darah)',
    category: 'Layanan Farmasi',
    desc: 'Pemeriksaan tekanan darah dasar & pencatatan kesehatan saat berkunjung ke apotek mitra.',
    partner: OWN_PHARMACY.name,
    cost: 35,
    Icon: HeartPulse,
  },
  {
    id: 'donasi-ipal',
    title: 'Kontribusi Koagulan Air Bersih IPAL Komunal',
    category: 'Dampak Lingkungan',
    desc: 'Dukung pengolahan foil blister menjadi koagulan tawas (skala uji) untuk penjernihan air IPAL komunal.',
    partner: 'Mitra Pengolah Berizin OLAH',
    cost: 40,
    Icon: Droplets,
  },
];

const QUIZ_OPTIONS = [
  { id: 'a', text: 'Dibuang ke tempat sampah rumah atau kloset', correct: false },
  { id: 'b', text: 'Disimpan di lemari obat untuk sakit berikutnya', correct: false },
  { id: 'c', text: 'Dikembalikan beserta blisternya ke drop box apotek mitra', correct: true },
];

type TabKey = 'claim' | 'rewards' | 'tickets';

export function buildPointQrPayload(code: string, points: number, pillar: string): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/warga/SISA-CONTOH/poin?claim=${encodeURIComponent(code)}&pts=${points}&pillar=${pillar}`;
}

export default function PoinSisa() {
  const plan = useWargaPlan();
  const { search } = useLocation();
  const {
    memberId,
    doses,
    pointsBalance,
    totalEarnedPoints,
    unclaimedTokens,
    pointHistory,
    vouchers,
    isCodeClaimed,
    claimPointToken,
    claimByCodeString,
    redeemReward,
    showToast,
  } = useSisa();

  const [tab, setTab] = useState<TabKey>('claim');
  const [codeInput, setCodeInput] = useState('');
  const [scanOpen, setScanOpen] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [confirmReward, setConfirmReward] = useState<RewardCatalogItem | null>(null);
  const [activeVoucher, setActiveVoucher] = useState<RedeemedVoucher | null>(null);
  const [quizChoice, setQuizChoice] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanIntervalRef = useRef<number | undefined>(undefined);

  // Dose mission calculations
  const taken = doses[plan.code] ?? [];
  const takenCount = Array.from({ length: plan.total }, (_, i) => Boolean(taken[i])).filter(Boolean).length;
  const times = DOSE_TIMES[plan.freq] ?? DOSE_TIMES[3];
  const todayBase = (plan.dayIndex - 1) * plan.freq;
  const todayTakenCount = times.filter((_, i) => Boolean(taken[todayBase + i])).length;

  const dailyDoseCode = `DOSIS-HARI-${plan.code}-D${plan.dayIndex}`;
  const dailyDoseClaimed = isCodeClaimed(dailyDoseCode);
  const dailyDoseReady = todayTakenCount > 0 && !dailyDoseClaimed;

  const therapyClaimCode = `TERAPI-${plan.code}`;
  const therapyClaimed = isCodeClaimed(therapyClaimCode);
  const therapyComplete = takenCount === plan.total && plan.total > 0;
  const therapyClaimable = therapyComplete && !therapyClaimed;

  const eduClaimed = isCodeClaimed('EDU-LITERASI');
  const quizClaimed = isCodeClaimed('KUIS-PILAH-1');
  const quizCorrect = quizChoice === 'c';

  const readyClaimCount =
    unclaimedTokens.length +
    (dailyDoseReady ? 1 : 0) +
    (therapyClaimable ? 1 : 0) +
    (!quizClaimed && quizCorrect ? 1 : 0);

  const activeTicketCount = vouchers.filter((v) => !v.used).length;

  // Tier progression
  const tier =
    totalEarnedPoints >= 70
      ? { name: 'Duta Sirkular SISA', next: null, pct: 100 }
      : totalEarnedPoints >= 30
        ? {
            name: 'Warga Peduli AMR',
            next: `${70 - totalEarnedPoints} poin ke Duta Sirkular`,
            pct: Math.round(((totalEarnedPoints - 30) / 40) * 100),
          }
        : {
            name: 'Mitra Hijau Pemula',
            next: `${30 - totalEarnedPoints} poin ke Warga Peduli AMR`,
            pct: Math.round((totalEarnedPoints / 30) * 100),
          };

  const stopCamera = useCallback(() => {
    window.clearInterval(scanIntervalRef.current);
    scanIntervalRef.current = undefined;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setScanOpen(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  // Auto-claim when opened directly via QR Point link (?claim=POIN-XXXX&pts=15)
  useEffect(() => {
    const hashQuery = window.location.hash.split('?')[1];
    if (!hashQuery) return;
    const params = new URLSearchParams(hashQuery);
    const claimParam = params.get('claim');
    if (claimParam && !isCodeClaimed(claimParam)) {
      const res = claimByCodeString(window.location.hash);
      if (res.ok) showToast(res.message);
    }
  }, [claimByCodeString, isCodeClaimed, showToast]);

  const startQrCamera = async () => {
    stopCamera();
    setScanError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setScanError('Kamera tidak tersedia di browser ini. Ketik kode POIN-… atau unggah foto QR.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 960 }, height: { ideal: 640 } },
        audio: false,
      });
      streamRef.current = stream;
      setScanOpen(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      }, 40);

      const canvas = document.createElement('canvas');
      let busy = false;
      scanIntervalRef.current = window.setInterval(async () => {
        if (busy) return;
        const v = videoRef.current;
        if (!v || v.readyState < 2 || v.videoWidth === 0) return;
        busy = true;
        try {
          const scale = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight));
          canvas.width = Math.round(v.videoWidth * scale);
          canvas.height = Math.round(v.videoHeight * scale);
          canvas.getContext('2d')?.drawImage(v, 0, 0, canvas.width, canvas.height);
          const raw = await detectBarcodeFromCanvas(canvas);
          if (raw) {
            const res = claimByCodeString(raw);
            if (res.ok) {
              stopCamera();
              showToast(res.message);
            } else {
              setScanError(res.message);
            }
          }
        } finally {
          busy = false;
        }
      }, 300);
    } catch {
      setScanError('Izin kamera belum aktif. Ketik kode klaim manual atau unggah gambar QR.');
    }
  };

  const onUploadQr = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setScanError(null);
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('gagal'));
        el.src = url;
      });
      const c = document.createElement('canvas');
      const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
      const raw = await detectBarcodeFromCanvas(c);
      if (!raw) {
        setScanError('Kode QR tidak ditemukan pada gambar tersebut.');
        return;
      }
      const res = claimByCodeString(raw);
      if (res.ok) showToast(res.message);
      else setScanError(res.message);
    } catch {
      setScanError('Gagal membaca berkas gambar QR.');
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const submitManualCode = (e: FormEvent) => {
    e.preventDefault();
    const res = claimByCodeString(codeInput);
    showToast(res.message);
    if (res.ok) {
      setCodeInput('');
      setScanError(null);
    }
  };

  const confirmAndRedeem = () => {
    if (!confirmReward) return;
    const v = redeemReward({
      id: confirmReward.id,
      title: confirmReward.title,
      category: confirmReward.category,
      partner: confirmReward.partner,
      cost: confirmReward.cost,
    });
    setConfirmReward(null);
    if (!v) {
      showToast('Saldo poin belum mencukupi');
      return;
    }
    setActiveVoucher(v);
    setTab('tickets');
    showToast(`Tiket klaim ${v.code} berhasil diterbitkan!`);
  };

  const syncedActiveVoucher = activeVoucher ? vouchers.find((v) => v.id === activeVoucher.id) ?? activeVoucher : null;
  const baseRoute = `/warga/${plan.code}`;

  return (
    <Screen
      nav="warga"
      header={<WargaHeader subtitle="Sistem Poin & Klaim Sirkular · tanpa nama & tanpa nomor telepon" />}
      overlay={
        <>
          {confirmReward && (
            <Sheet title="Konfirmasi Klaim Hadiah" onClose={() => setConfirmReward(null)}>
              <div className="space-y-3">
                <div className="rounded-card bg-tint p-3.5">
                  <span className="text-label text-mid">{confirmReward.category}</span>
                  <p className="mt-0.5 text-h2 text-deep">{confirmReward.title}</p>
                  <p className="mt-1 text-small text-ink-2">Lokasi klaim: {confirmReward.partner}</p>
                </div>
                <div className="card divide-y divide-line">
                  <div className="flex justify-between px-4 py-2.5 text-small">
                    <span className="text-ink-2">Saldo saat ini</span>
                    <span className="font-semibold text-ink">{pointsBalance} poin</span>
                  </div>
                  <div className="flex justify-between px-4 py-2.5 text-small">
                    <span className="text-ink-2">Poin ditukar</span>
                    <span className="font-semibold text-mid">−{confirmReward.cost} poin</span>
                  </div>
                  <div className="flex justify-between px-4 py-2.5 text-small">
                    <span className="text-ink-2">Sisa saldo</span>
                    <span className="font-bold text-deep">{pointsBalance - confirmReward.cost} poin</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Button variant="secondary" onClick={() => setConfirmReward(null)}>
                    Batal
                  </Button>
                  <Button variant="gradient" icon={<Ticket size={17} />} onClick={confirmAndRedeem}>
                    Terbitkan Tiket
                  </Button>
                </div>
              </div>
            </Sheet>
          )}

          {syncedActiveVoucher && (
            <Sheet title="Tiket Klaim Mitra SISA" onClose={() => setActiveVoucher(null)}>
              <div className="flex flex-col items-center text-center">
                <span
                  className={cx(
                    'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-label font-semibold',
                    syncedActiveVoucher.used ? 'bg-tint-2 text-deep' : 'bg-warn-bg text-ink ring-1 ring-inset ring-warn',
                  )}
                >
                  {syncedActiveVoucher.used ? (
                    <>
                      <CheckCircle2 size={14} className="text-ok" />
                      Sudah Diverifikasi Mitra
                    </>
                  ) : (
                    'Aktif · Siap Diklaim di Mitra'
                  )}
                </span>

                <p className="mt-2.5 text-h2 text-deep">{syncedActiveVoucher.title}</p>
                <p className="text-small text-ink-2">{syncedActiveVoucher.partner}</p>

                <div className="mt-4 rounded-card border border-line bg-card p-3.5">
                  <QRCodeSVG
                    value={`SISA-KLAIM:${syncedActiveVoucher.code}|${syncedActiveVoucher.title}|${memberId}`}
                    size={176}
                    fgColor="#0B2B3C"
                    bgColor="#FFFFFF"
                    level="M"
                  />
                </div>
                <p className="mt-3 font-mono text-[22px] font-bold tracking-[2px] text-deep">{syncedActiveVoucher.code}</p>
                <p className="mt-1 text-[12px] text-ink-2">
                  Kartu Anonim: <b className="font-mono">{memberId}</b> · Ditukar {fmtDateShort(syncedActiveVoucher.date)}
                </p>

                {syncedActiveVoucher.used && syncedActiveVoucher.verifiedBy ? (
                  <p className="mt-3 w-full rounded-input bg-tint p-2.5 text-small text-deep">
                    Diverifikasi oleh <b>{syncedActiveVoucher.verifiedBy}</b>
                    {syncedActiveVoucher.verifiedAt ? ` pukul ${fmtTime(syncedActiveVoucher.verifiedAt)}` : ''}
                  </p>
                ) : (
                  <p className="mt-3 w-full rounded-input bg-surface p-2.5 text-[12px] text-ink-2">
                    Tunjukkan kode/QR ini ke Apoteker (menu <b>Apoteker → Poin & Klaim</b>) atau petugas Bank Sampah Mitra untuk
                    diverifikasi.
                  </p>
                )}

                <Button variant="secondary" size="sm" block className="mt-4" onClick={() => setActiveVoucher(null)}>
                  Tutup Tiket
                </Button>
              </div>
            </Sheet>
          )}
        </>
      }
    >
      <div className="space-y-4 px-5 pb-6 pt-4">
        {/* Kartu Identitas Poin Anonim Warga */}
        <section className="rounded-card bg-sisa-grad p-4 text-white shadow-card">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] text-white/75">ID ANONIM · {memberId}</p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-[34px] font-bold leading-9">{pointsBalance}</span>
                <span className="text-small text-white/85">Poin SISA</span>
              </div>
            </div>
            <span className="glass inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold">
              <Award size={13} className="text-light" />
              {tier.name}
            </span>
          </div>

          {/* Bar progres jenjang */}
          <div className="mt-3">
            <div className="flex items-center justify-between text-[11px] text-white/80">
              <span>Total terkumpul: {totalEarnedPoints} poin</span>
              <span>{tier.next ?? 'Jenjang tertinggi tercapai'}</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-light transition-all duration-300" style={{ width: `${Math.max(8, tier.pct)}%` }} />
            </div>
          </div>
        </section>

        {/* Navigasi 3 Tab Sistem Klaim */}
        <div role="tablist" aria-label="Menu Poin SISA" className="grid grid-cols-3 gap-1 rounded-btn bg-tint p-1">
          {(
            [
              ['claim', 'Klaim Poin', readyClaimCount],
              ['rewards', 'Klaim Hadiah', 0],
              ['tickets', 'Tiket Saya', activeTicketCount],
            ] as const
          ).map(([key, label, badge]) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  stopCamera();
                  setTab(key);
                }}
                className={cx(
                  'relative flex h-10 items-center justify-center gap-1 rounded-input text-[12px] font-semibold transition duration-200',
                  active ? 'bg-card text-deep shadow-card' : 'text-ink-2',
                )}
              >
                <span>{label}</span>
                {badge > 0 && (
                  <span
                    className={cx(
                      'grid h-4 min-w-[16px] place-items-center rounded-full px-1 text-[10px] font-bold',
                      active ? 'bg-mid text-white' : 'bg-deep text-white',
                    )}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ==================== TAB 1: KLAIM POIN ==================== */}
        {tab === 'claim' && (
          <div className="space-y-4">
            {/* 1. Tiket Struk Mitra yang Siap Diklaim 1-Ketuk */}
            <section className="card space-y-2.5 border border-mid/25 bg-tint/45 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles size={17} className="text-mid" />
                  <h2 className="text-h2 text-deep">Tiket siap diklaim</h2>
                </div>
                <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-semibold text-mid">
                  {unclaimedTokens.length} tiket
                </span>
              </div>

              {unclaimedTokens.length === 0 ? (
                <p className="rounded-input bg-card p-3 text-small text-ink-2">
                  Semua tiket struk apotek sudah diklaim. Kembalikan obat sisa (PILAH) atau setor blister kosong (OLAH) di apotek untuk
                  menerima tiket klaim baru.
                </p>
              ) : (
                unclaimedTokens.map((tok) => (
                  <div key={tok.code} className="flex items-center justify-between gap-3 rounded-input bg-card p-3 shadow-card">
                    <div className="min-w-0 flex-1">
                      <span className="inline-block rounded-full bg-tint px-2 py-0.5 text-[10px] font-semibold text-mid">
                        PILAR {tok.pillar} · {tok.code}
                      </span>
                      <p className="mt-1 text-small font-semibold text-deep">{tok.label}</p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => {
                        claimPointToken(tok);
                        showToast(`Klaim berhasil! +${tok.points} Poin SISA ditambahkan`);
                      }}
                    >
                      Klaim +{tok.points}
                    </Button>
                  </div>
                ))
              )}
            </section>

            {/* 2. Pindai QR / Input Kode Klaim dari Struk Apotek atau Bank Sampah */}
            <section className="card space-y-3 p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-h2 text-deep">Klaim kode / QR struk</h2>
                <QrCode size={18} className="text-mid" />
              </div>
              <p className="text-small text-ink-2">
                Pindai QR atau ketik kode <b className="font-mono text-ink">POIN-…</b> yang diberikan apoteker saat menyerahkan obat
                sisa / blister kosong.
              </p>

              {scanOpen ? (
                <div className="space-y-2">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-card bg-deep">
                    <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
                    <span className="pointer-events-none absolute left-6 right-6 h-0.5 animate-scan rounded-full bg-light shadow-[0_0_12px_2px_rgba(95,211,188,0.7)]" />
                  </div>
                  <Button variant="secondary" size="sm" block icon={<X size={16} />} onClick={stopCamera}>
                    Tutup kamera QR
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="secondary" size="sm" block icon={<Camera size={16} />} onClick={() => void startQrCamera()}>
                    Scan QR Poin
                  </Button>
                  <label className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-btn border-[1.5px] border-mid bg-card px-3 text-[13px] font-semibold text-mid transition active:bg-tint">
                    <ImageUp size={16} />
                    Foto QR
                    <input type="file" accept="image/*" className="sr-only" onChange={onUploadQr} />
                  </label>
                </div>
              )}

              {scanError && (
                <div className="flex items-start gap-2 rounded-input bg-warn-bg p-2.5 text-small text-ink">
                  <TriangleAlert size={15} className="mt-0.5 shrink-0 text-warn" />
                  <span>{scanError}</span>
                </div>
              )}

              <form onSubmit={submitManualCode} className="flex gap-2">
                <input
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="Kode klaim (mis. POIN-PB7K2)"
                  aria-label="Kode klaim poin"
                  className="input h-11 flex-1 font-mono text-small uppercase"
                />
                <Button type="submit" size="sm" disabled={!codeInput.trim()}>
                  Klaim
                </Button>
              </form>
            </section>

            {/* 3. Misi Kepatuhan & Literasi (Bisa Diklaim Mandiri) */}
            <section className="card space-y-3 p-4">
              <h2 className="text-h2 text-deep">Misi kepatuhan & literasi</h2>

              {/* Misi A: Dosis Hari Ini */}
              <div className="rounded-input border border-line p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-small font-semibold text-ink">Disiplin Dosis Hari ke-{plan.dayIndex}</p>
                    <p className="text-[11px] text-ink-2">
                      Tandai dosis hari ini di menu Pengingat ({todayTakenCount}/{times.length} dosis hari ini)
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-tint px-2 py-0.5 text-[11px] font-bold text-mid">+5 poin</span>
                </div>
                <div className="mt-2.5">
                  {dailyDoseClaimed ? (
                    <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-ok">
                      <Check size={14} strokeWidth={3} /> Sudah diklaim hari ini
                    </span>
                  ) : dailyDoseReady ? (
                    <Button
                      size="sm"
                      block
                      onClick={() => {
                        claimPointToken({
                          code: dailyDoseCode,
                          points: 5,
                          label: `Disiplin minum dosis Hari ke-${plan.dayIndex} (${plan.code})`,
                          pillar: 'CEGAH',
                          date: new Date().toISOString(),
                        });
                        showToast('Klaim berhasil! +5 Poin disiplin dosis harian');
                      }}
                    >
                      Klaim +5 Poin Hari Ini
                    </Button>
                  ) : (
                    <Link
                      to={`${baseRoute}${search}`}
                      className="inline-flex h-9 w-full items-center justify-center rounded-btn border border-line bg-surface text-[12px] font-semibold text-deep active:bg-tint"
                    >
                      Tandai Dosis di Pengingat →
                    </Link>
                  )}
                </div>
              </div>

              {/* Misi B: Tuntas Terapi 100% */}
              <div className="rounded-input border border-line p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-small font-semibold text-ink">Tuntaskan Terapi {plan.product.name}</p>
                    <p className="text-[11px] text-ink-2">
                      Habiskan seluruh jadwal terapi sesuai resep ({takenCount}/{plan.total} dosis)
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-tint px-2 py-0.5 text-[11px] font-bold text-mid">+20 poin</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-tint">
                  <div
                    className="h-full rounded-full bg-mid transition-all duration-200"
                    style={{ width: `${Math.round((takenCount / Math.max(1, plan.total)) * 100)}%` }}
                  />
                </div>
                {therapyClaimed ? (
                  <span className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-ok">
                    <Check size={14} strokeWidth={3} /> Bonus ketuntasan sudah diklaim
                  </span>
                ) : therapyClaimable ? (
                  <Button
                    size="sm"
                    block
                    className="mt-2.5"
                    onClick={() => {
                      claimPointToken({
                        code: therapyClaimCode,
                        points: 20,
                        label: `Tuntas 100% terapi ${plan.product.name} (${plan.code})`,
                        pillar: 'CEGAH',
                        date: new Date().toISOString(),
                      });
                      showToast('Klaim berhasil! +20 Poin ketuntasan terapi');
                    }}
                  >
                    Klaim +20 Poin Terapi Tuntas
                  </Button>
                ) : null}
              </div>

              {/* Misi C: Baca 3 Kartu Edukasi */}
              <div className="flex items-center justify-between gap-3 rounded-input border border-line p-3">
                <div className="min-w-0">
                  <p className="text-small font-semibold text-ink">Baca 3 Kartu Edukasi AMR</p>
                  <p className="text-[11px] text-ink-2">Cara aman mengelola sisa obat rumah tangga</p>
                </div>
                {eduClaimed ? (
                  <span className="shrink-0 inline-flex items-center gap-1 text-[12px] font-semibold text-ok">
                    <Check size={14} strokeWidth={3} /> Diklaim
                  </span>
                ) : (
                  <Link
                    to={`${baseRoute}/edukasi${search}`}
                    className="shrink-0 rounded-btn border border-mid px-3 py-1.5 text-[12px] font-semibold text-mid active:bg-tint"
                  >
                    +5 Poin →
                  </Link>
                )}
              </div>
            </section>

            {/* 4. Kuis Kilat Pemahaman SISA (+10 Poin Langsung Klaim!) */}
            <section className="card space-y-3 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <HelpCircle size={18} className="text-mid" />
                  <h2 className="text-h2 text-deep">Kuis kilat pemahaman</h2>
                </div>
                <span className="rounded-full bg-tint px-2.5 py-0.5 text-[11px] font-bold text-mid">+10 poin</span>
              </div>

              {quizClaimed ? (
                <p className="flex items-center gap-2 rounded-input bg-tint p-3 text-small font-medium text-deep">
                  <CheckCircle2 size={18} className="shrink-0 text-ok" />
                  Kuis sudah dijawab benar & +10 poin telah diklaim!
                </p>
              ) : (
                <>
                  <p className="text-small font-medium text-ink">
                    Ke mana sebaiknya sisa kapsul antibiotik dalam blister dikembalikan?
                  </p>
                  <div className="space-y-2">
                    {QUIZ_OPTIONS.map((opt) => {
                      const picked = quizChoice === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setQuizChoice(opt.id)}
                          className={cx(
                            'flex w-full items-center gap-2.5 rounded-input border p-2.5 text-left text-small transition',
                            picked
                              ? opt.correct
                                ? 'border-ok bg-tint font-medium text-deep'
                                : 'border-warn bg-warn-bg text-ink'
                              : 'border-line bg-card text-ink active:bg-surface',
                          )}
                        >
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-current text-[11px] font-bold uppercase">
                            {opt.id}
                          </span>
                          <span>{opt.text}</span>
                        </button>
                      );
                    })}
                  </div>

                  {quizChoice && !quizCorrect && (
                    <p className="text-[12px] text-ink-2">
                      Kurang tepat — membuang obat ke sampah/kloset atau menyimpannya berisiko mencemari air & memicu resistensi. Coba
                      pilihan lain!
                    </p>
                  )}

                  {quizCorrect && (
                    <Button
                      variant="gradient"
                      size="sm"
                      block
                      icon={<Gift size={16} />}
                      onClick={() => {
                        claimPointToken({
                          code: 'KUIS-PILAH-1',
                          points: 10,
                          label: 'Menjawab benar kuis pemilahan sisa antibiotik',
                          pillar: 'MISI',
                          date: new Date().toISOString(),
                        });
                        showToast('Klaim berhasil! +10 Poin kuis pemahaman SISA');
                      }}
                    >
                      Jawaban Benar! Klaim +10 Poin
                    </Button>
                  )}
                </>
              )}
            </section>
          </div>
        )}

        {/* ==================== TAB 2: KLAIM HADIAH ==================== */}
        {tab === 'rewards' && (
          <div className="space-y-3">
            <div className="rounded-card bg-tint p-3.5 text-small text-ink-2">
              Pilih manfaat non-tunai di bawah untuk menerbitkan <b className="text-deep">Tiket Klaim QR (KLAIM-XXXX)</b> yang dapat
              ditukarkan di 10 Apotek Mitra atau 2 Bank Sampah Uji Coba SISA.
            </div>

            {REWARDS.map((r) => {
              const enough = pointsBalance >= r.cost;
              const Icon = r.Icon;
              return (
                <article key={r.id} className="card p-4">
                  <div className="flex items-start gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-card bg-tint-2 text-mid">
                      <Icon size={22} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-mid">{r.category}</span>
                        <span className="shrink-0 rounded-full bg-tint px-2.5 py-0.5 text-label font-bold text-deep">
                          {r.cost} poin
                        </span>
                      </div>
                      <h3 className="mt-0.5 text-body font-semibold text-ink">{r.title}</h3>
                      <p className="mt-1 text-small text-ink-2">{r.desc}</p>
                      <p className="mt-1 text-[11px] text-ink-3">Lokasi klaim: {r.partner}</p>
                    </div>
                  </div>
                  <Button
                    variant={enough ? 'primary' : 'secondary'}
                    size="sm"
                    block
                    disabled={!enough}
                    className="mt-3"
                    icon={<Gift size={16} />}
                    onClick={() => setConfirmReward(r)}
                  >
                    {enough ? `Klaim Hadiah (${r.cost} Poin)` : `Kurang ${r.cost - pointsBalance} poin lagi`}
                  </Button>
                </article>
              );
            })}
          </div>
        )}

        {/* ==================== TAB 3: TIKET & RIWAYAT ==================== */}
        {tab === 'tickets' && (
          <div className="space-y-4">
            <section className="card p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-h2 text-deep">Tiket klaim hadiah</h2>
                <span className="text-small text-ink-2">{vouchers.length} tiket</span>
              </div>

              {vouchers.length === 0 ? (
                <div className="rounded-input bg-surface p-4 text-center text-small text-ink-2">
                  Belum ada tiket hadiah. Tukarkan poin Anda pada tab <b>Klaim Hadiah</b>.
                </div>
              ) : (
                <div className="divide-y divide-line">
                  {vouchers.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setActiveVoucher(v)}
                      className="flex w-full items-center gap-3 py-3 text-left transition active:bg-tint"
                    >
                      <span
                        className={cx(
                          'grid h-10 w-10 shrink-0 place-items-center rounded-full',
                          v.used ? 'bg-tint text-ok' : 'bg-warn-bg text-deep',
                        )}
                      >
                        {v.used ? <CheckCircle2 size={20} /> : <Ticket size={19} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-small font-semibold text-ink">{v.title}</span>
                        <span className="block font-mono text-[11px] text-ink-2">
                          {v.code} · {v.used ? `Terverifikasi (${v.verifiedBy ?? 'Mitra'})` : 'Siap diklaim · Ketuk untuk QR'}
                        </span>
                      </span>
                      <QrCode size={18} className="shrink-0 text-mid" />
                    </button>
                  ))}
                </div>
              )}
            </section>

            <section className="card p-4">
              <h2 className="mb-2.5 text-h2 text-deep">Riwayat mutasi poin</h2>
              <div className="divide-y divide-line">
                {pointHistory.map((h) => (
                  <div key={h.id} className="flex items-center justify-between gap-3 py-2.5 text-small">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{h.label}</p>
                      <p className="text-[11px] text-ink-2">
                        {fmtDateShort(h.date)}
                        {h.code ? ` · ${h.code}` : ''}
                      </p>
                    </div>
                    <span className={cx('shrink-0 font-bold', h.delta > 0 ? 'text-ok' : 'text-ink-2')}>
                      {h.delta > 0 ? `+${h.delta}` : h.delta}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        <div className="flex gap-3 rounded-card bg-tint p-4">
          <Lock size={18} className="mt-0.5 shrink-0 text-mid" />
          <p className="text-small text-ink-2">
            <b>Sistem Insentif Etis SISA:</b> Poin hanya diperoleh dari kepatuhan menuntaskan terapi & pengembalian limbah obat/blister
            (bukan dari pembelian obat), disimpan anonim tanpa identitas pribadi.
          </p>
        </div>
      </div>
    </Screen>
  );
}
