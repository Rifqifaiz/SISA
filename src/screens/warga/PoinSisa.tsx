import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Award,
  Camera,
  Check,
  Gift,
  HeartPulse,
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
import { cx, fmtDateShort } from '../../lib/format';
import { detectBarcodeFromCanvas } from '../../lib/packagingScanner';
import { useSisa } from '../../store/SisaContext';
import type { RedeemedVoucher } from '../../types';
import { WargaHeader, useWargaPlan } from './shared';

interface RewardCatalogItem {
  id: string;
  title: string;
  desc: string;
  partner: string;
  cost: number;
  Icon: LucideIcon;
}

const REWARDS: RewardCatalogItem[] = [
  {
    id: 'pouch-pilah',
    title: 'Kantong Pilah Obat Rumah Tangga',
    desc: 'Pouch pemisah obat sisa & blister kosong di rumah agar tidak tercampur sampah dapur.',
    partner: OWN_PHARMACY.name,
    cost: 15,
    Icon: ShoppingBag,
  },
  {
    id: 'konsultasi-apoteker',
    title: 'Konsultasi & Cek Interaksi Obat',
    desc: 'Sesi tinjau obat rutin & edukasi kepatuhan bersama apoteker mitra SISA.',
    partner: `${OWN_PHARMACY.name} (${OWN_PHARMACY.pharmacistShort})`,
    cost: 20,
    Icon: Stethoscope,
  },
  {
    id: 'bank-sampah',
    title: 'Konversi Tabungan Bank Sampah',
    desc: 'Kredit apresiasi daur ulang kemasan sekunder & blister kosong di bank sampah mitra.',
    partner: 'Bank Sampah Mitra SISA Depok',
    cost: 25,
    Icon: Recycle,
  },
  {
    id: 'skrining-tensi',
    title: 'Pemeriksaan Tekanan Darah Dasar',
    desc: 'Layanan cek tensi gratis saat kunjungan pengembalian obat sisa di apotek mitra.',
    partner: OWN_PHARMACY.name,
    cost: 30,
    Icon: HeartPulse,
  },
];

export function buildPointQrPayload(code: string, points: number, pillar: string): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/warga/SISA-CONTOH/poin?claim=${encodeURIComponent(code)}&pts=${points}&pillar=${pillar}`;
}

export default function PoinSisa() {
  const plan = useWargaPlan();
  const {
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
    toggleVoucherUsed,
    showToast,
  } = useSisa();

  const [codeInput, setCodeInput] = useState('');
  const [scanOpen, setScanOpen] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [activeVoucher, setActiveVoucher] = useState<RedeemedVoucher | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanIntervalRef = useRef<number | undefined>(undefined);

  const taken = doses[plan.code] ?? [];
  const takenCount = Array.from({ length: plan.total }, (_, i) => Boolean(taken[i])).filter(Boolean).length;
  const therapyComplete = takenCount === plan.total && plan.total > 0;
  const therapyClaimCode = `TERAPI-${plan.code}`;
  const therapyClaimable = therapyComplete && !isCodeClaimed(therapyClaimCode);

  const tierLabel =
    totalEarnedPoints >= 60 ? 'Duta Sirkular SISA' : totalEarnedPoints >= 30 ? 'Warga Peduli AMR' : 'Mitra Hijau Pemula';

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

  // Auto-claim if user opened a QR point link (?claim=POIN-XXXX&pts=15)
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
      setScanError('Izin kamera belum diberikan. Anda bisa mengetik kode klaim atau mengunggah gambar QR.');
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
        setScanError('Kode QR tidak terdeteksi pada gambar.');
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

  const handleRedeem = (r: RewardCatalogItem) => {
    const v = redeemReward({ id: r.id, title: r.title, partner: r.partner, cost: r.cost });
    if (!v) {
      showToast('Poin belum mencukupi untuk menukar voucher ini');
      return;
    }
    setActiveVoucher(v);
    showToast(`Voucher ${v.code} berhasil diterbitkan`);
  };

  const syncedActiveVoucher = activeVoucher ? vouchers.find((v) => v.id === activeVoucher.id) ?? activeVoucher : null;

  return (
    <Screen
      nav="warga"
      header={<WargaHeader subtitle="Apresiasi non-tunai · konsultasi apoteker & bank sampah mitra" />}
      overlay={
        syncedActiveVoucher && (
          <Sheet title="Voucher Mitra SISA" onClose={() => setActiveVoucher(null)}>
            <div className="flex flex-col items-center text-center">
              <span className="rounded-full bg-tint px-3 py-1 text-label text-mid">{syncedActiveVoucher.partner}</span>
              <p className="mt-2 text-h2 text-deep">{syncedActiveVoucher.title}</p>
              <div className="mt-4 rounded-card border border-line bg-card p-3.5">
                <QRCodeSVG
                  value={`SISA-VOUCHER:${syncedActiveVoucher.code}|${syncedActiveVoucher.title}|${syncedActiveVoucher.cost}pts`}
                  size={172}
                  fgColor="#0B2B3C"
                  bgColor="#FFFFFF"
                  level="M"
                />
              </div>
              <p className="mt-3 font-mono text-[20px] font-bold tracking-[2px] text-deep">{syncedActiveVoucher.code}</p>
              <p className="mt-1 text-small text-ink-2">
                Tunjukkan QR ini kepada petugas di <b>{syncedActiveVoucher.partner}</b>. Tanpa identitas pribadi.
              </p>

              <div className="mt-4 grid w-full grid-cols-2 gap-2">
                <Button
                  variant={syncedActiveVoucher.used ? 'secondary' : 'primary'}
                  size="sm"
                  icon={<Check size={16} />}
                  onClick={() => {
                    toggleVoucherUsed(syncedActiveVoucher.id);
                    showToast(syncedActiveVoucher.used ? 'Status voucher dikembalikan aktif' : 'Voucher ditandai sudah digunakan');
                  }}
                >
                  {syncedActiveVoucher.used ? 'Aktifkan lagi' : 'Tandai dipakai'}
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setActiveVoucher(null)}>
                  Tutup
                </Button>
              </div>
            </div>
          </Sheet>
        )
      }
    >
      <div className="space-y-4 px-5 pb-6 pt-4">
        {/* Kartu Saldo Utama */}
        <section className="rounded-card bg-sisa-grad p-5 text-white shadow-card">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-label text-white/80">Saldo Poin SISA</p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-[36px] font-bold leading-10">{pointsBalance}</span>
                <span className="text-body text-white/85">poin</span>
              </div>
            </div>
            <span className="glass inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-label">
              <Award size={14} className="text-light" />
              {tierLabel}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 rounded-input bg-white/[0.12] p-2.5 text-center">
            <div>
              <p className="text-[15px] font-bold">{totalEarnedPoints}</p>
              <p className="text-[10px] text-white/80">Total terkumpul</p>
            </div>
            <div className="border-x border-white/15">
              <p className="text-[15px] font-bold">{vouchers.filter((v) => !v.used).length}</p>
              <p className="text-[10px] text-white/80">Voucher aktif</p>
            </div>
            <div>
              <p className="text-[15px] font-bold">Anonim</p>
              <p className="text-[10px] text-white/80">Tanpa akun</p>
            </div>
          </div>
        </section>

        {/* Poin Siap Diklaim Otomatis (dari Terapi Tuntas atau Aktivitas Apotek PILAH/OLAH) */}
        {(therapyClaimable || unclaimedTokens.length > 0) && (
          <section className="card space-y-2.5 border border-mid/30 bg-tint/50 p-4">
            <div className="flex items-center gap-2">
              <Sparkles size={17} className="text-mid" />
              <h2 className="text-h2 text-deep">Poin siap diklaim</h2>
            </div>

            {therapyClaimable && (
              <div className="flex items-center justify-between gap-3 rounded-input bg-card p-3 shadow-card">
                <div className="min-w-0">
                  <p className="text-small font-semibold text-deep">Terapi {plan.product.name} tuntas 100%</p>
                  <p className="text-[11px] text-ink-2">Kode {plan.code} · {plan.total}/{plan.total} dosis selesai</p>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    claimPointToken({
                      code: therapyClaimCode,
                      points: 20,
                      label: `Tuntas jadwal terapi ${plan.product.name} (${plan.code})`,
                      pillar: 'CEGAH',
                      date: new Date().toISOString(),
                    });
                    showToast('+20 poin ketuntasan terapi diklaim!');
                  }}
                >
                  +20 Poin
                </Button>
              </div>
            )}

            {unclaimedTokens.map((tok) => (
              <div key={tok.code} className="flex items-center justify-between gap-3 rounded-input bg-card p-3 shadow-card">
                <div className="min-w-0">
                  <p className="truncate text-small font-semibold text-deep">{tok.label}</p>
                  <p className="font-mono text-[11px] text-ink-2">{tok.code} · Pilar {tok.pillar}</p>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    claimPointToken(tok);
                    showToast(`+${tok.points} poin berhasil diklaim!`);
                  }}
                >
                  +{tok.points} Poin
                </Button>
              </div>
            ))}
          </section>
        )}

        {/* Klaim Kode / Scan QR Poin dari Apotek atau Bank Sampah */}
        <section className="card space-y-3 p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-h2 text-deep">Klaim kode / QR apotek</h2>
            <span className="text-[11px] font-medium text-mid">+10 s.d. +25 poin</span>
          </div>
          <p className="text-small text-ink-2">
            Pindai QR poin dari apoteker saat menyerahkan obat sisa (PILAH) atau menyetor blister kosong (OLAH).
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
                Pindai QR Poin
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
              placeholder="Ketik kode (mis. POIN-P1234)"
              aria-label="Kode klaim poin"
              className="input h-11 flex-1 font-mono text-small uppercase"
            />
            <Button type="submit" size="sm" disabled={!codeInput.trim()}>
              Klaim
            </Button>
          </form>
        </section>

        {/* Cara Mendapatkan Poin */}
        <section className="card p-4">
          <h2 className="text-h2 text-deep">Skema perolehan poin</h2>
          <div className="mt-2.5 divide-y divide-line">
            {[
              ['Tuntaskan 100% jadwal pengingat antibiotik', '+20 poin'],
              ['Kembalikan obat sisa ke drop box apotek mitra', '+15 poin'],
              ['Setor blister kosong bersih ke apotek / bank sampah', '+10–25 poin'],
              ['Selesaikan baca 3 kartu Edukasi AMR & limbah obat', '+5 poin'],
            ].map(([act, pts]) => (
              <div key={act} className="flex items-center justify-between gap-3 py-2.5 text-small">
                <span className="text-ink">{act}</span>
                <span className="shrink-0 rounded-full bg-tint px-2.5 py-0.5 font-semibold text-mid">{pts}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Katalog Tukar Poin */}
        <section className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-h2 text-deep">Tukar Poin SISA</h2>
            <span className="text-small text-ink-2">Non-tunai & etis</span>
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
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-body font-semibold text-ink">{r.title}</h3>
                      <span className="shrink-0 rounded-full bg-tint px-2.5 py-0.5 text-label font-bold text-deep">
                        {r.cost} poin
                      </span>
                    </div>
                    <p className="mt-1 text-small text-ink-2">{r.desc}</p>
                    <p className="mt-1 text-[11px] font-medium text-mid">Mitra: {r.partner}</p>
                  </div>
                </div>
                <Button
                  variant={enough ? 'primary' : 'secondary'}
                  size="sm"
                  block
                  disabled={!enough}
                  className="mt-3"
                  icon={<Gift size={16} />}
                  onClick={() => handleRedeem(r)}
                >
                  {enough ? `Tukar ${r.cost} Poin` : `Butuh ${r.cost - pointsBalance} poin lagi`}
                </Button>
              </article>
            );
          })}
        </section>

        {/* Voucher Saya */}
        {vouchers.length > 0 && (
          <section className="card p-4">
            <h2 className="mb-2.5 text-h2 text-deep">Voucher saya</h2>
            <div className="divide-y divide-line">
              {vouchers.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setActiveVoucher(v)}
                  className="flex w-full items-center gap-3 py-3 text-left transition active:bg-tint"
                >
                  <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-full', v.used ? 'bg-surface text-ink-3' : 'bg-tint-2 text-mid')}>
                    <Ticket size={19} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cx('block truncate text-small font-semibold', v.used ? 'text-ink-2 line-through' : 'text-ink')}>
                      {v.title}
                    </span>
                    <span className="block font-mono text-[11px] text-ink-2">
                      {v.code} · {v.used ? 'Sudah dipakai' : 'Ketuk untuk QR'}
                    </span>
                  </span>
                  <QrCode size={18} className={v.used ? 'text-ink-3' : 'text-mid'} />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Riwayat Mutasi Poin */}
        <section className="card p-4">
          <h2 className="mb-2.5 text-h2 text-deep">Riwayat poin</h2>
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

        <div className="flex gap-3 rounded-card bg-tint p-4">
          <Lock size={18} className="mt-0.5 shrink-0 text-mid" />
          <p className="text-small text-ink-2">
            <b>Etika & Privasi Farmasi:</b> Poin SISA disimpan secara lokal di perangkat warga tanpa nama/nomor telepon, dan hanya dapat
            ditukar layanan edukasi/kesehatan dasar atau tabungan bank sampah (bukan potongan harga pembelian obat).
          </p>
        </div>
      </div>
    </Screen>
  );
}
