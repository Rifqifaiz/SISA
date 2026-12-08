import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Camera, Check, CheckCircle2, Gift, QrCode, ShieldCheck, Ticket, TriangleAlert, X } from 'lucide-react';
import { AppHeader, Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { Sheet } from '../../components/Sheet';
import { OWN_PHARMACY } from '../../data/pharmacies';
import { cx, fmtDateShort, fmtTime } from '../../lib/format';
import { detectBarcodeFromCanvas } from '../../lib/packagingScanner';
import { useSisa } from '../../store/SisaContext';
import type { Pillar, PointToken } from '../../types';
import { buildPointQrPayload } from '../warga/PoinSisa';

const QUICK_ISSUE_PRESETS: Array<{ label: string; desc: string; points: number; pillar: Pillar }> = [
  {
    label: 'Drop box obat sisa umum',
    desc: 'Warga mengembalikan sisa obat bebas / keras umum ke drop box',
    points: 15,
    pillar: 'PILAH',
  },
  {
    label: 'Drop box antibiotik / risiko tinggi',
    desc: 'Warga mengembalikan sisa antibiotik/hormon utuh dalam blister',
    points: 20,
    pillar: 'PILAH',
  },
  {
    label: 'Setor blister kosong bersih',
    desc: 'Warga menyetor kemasan blister kosong untuk jalur OLAH',
    points: 10,
    pillar: 'OLAH',
  },
];

export default function ApotekerPoin() {
  const {
    issuedTokens,
    isCodeClaimed,
    issueManualPointToken,
    vouchers,
    verifyVoucherClaim,
    showToast,
  } = useSisa();

  const [verifyInput, setVerifyInput] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [shownToken, setShownToken] = useState<PointToken | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | undefined>(undefined);

  const pendingVouchers = vouchers.filter((v) => !v.used);
  const verifiedVouchers = vouchers.filter((v) => v.used);

  const stopCamera = useCallback(() => {
    window.clearInterval(timerRef.current);
    timerRef.current = undefined;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setScanning(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const startVerifyCamera = async () => {
    stopCamera();
    setScanError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setScanError('Kamera tidak tersedia di browser ini. Ketik kode KLAIM-… di bawah.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 960 }, height: { ideal: 640 } },
        audio: false,
      });
      streamRef.current = stream;
      setScanning(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      }, 40);

      const canvas = document.createElement('canvas');
      let busy = false;
      timerRef.current = window.setInterval(async () => {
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
            const res = verifyVoucherClaim(raw);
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
      setScanError('Izin kamera belum aktif. Gunakan input kode tiket KLAIM-… di bawah.');
    }
  };

  const handleManualVerify = (e: FormEvent) => {
    e.preventDefault();
    const res = verifyVoucherClaim(verifyInput);
    showToast(res.message);
    if (res.ok) {
      setVerifyInput('');
      setScanError(null);
    }
  };

  return (
    <Screen
      nav="apoteker"
      header={
        <AppHeader
          title="Poin & Klaim Warga"
          subtitle={`${OWN_PHARMACY.name} · ${OWN_PHARMACY.pharmacistShort}`}
          back="/apoteker"
        />
      }
      overlay={
        shownToken && (
          <Sheet title="QR Klaim Poin Warga" onClose={() => setShownToken(null)}>
            <div className="flex flex-col items-center text-center">
              <span className="rounded-full bg-tint px-3 py-1 text-label font-semibold text-mid">
                +{shownToken.points} Poin · Pilar {shownToken.pillar}
              </span>
              <p className="mt-2 text-body font-semibold text-deep">{shownToken.label}</p>
              <div className="mt-4 rounded-card border border-line bg-card p-3.5">
                <QRCodeSVG
                  value={buildPointQrPayload(shownToken.code, shownToken.points, shownToken.pillar)}
                  size={184}
                  fgColor="#0B2B3C"
                  bgColor="#FFFFFF"
                  level="M"
                />
              </div>
              <p className="mt-3 font-mono text-[22px] font-bold tracking-[2px] text-deep">{shownToken.code}</p>
              <p className="mt-1 text-small text-ink-2">
                Minta warga memindai QR ini atau memasukkan kode di menu <b>Warga → Poin → Klaim Poin</b>.
              </p>
              <Button size="sm" block className="mt-4" onClick={() => setShownToken(null)}>
                Selesai
              </Button>
            </div>
          </Sheet>
        )
      }
    >
      <div className="space-y-4 px-5 pb-6 pt-4">
        {/* 1. Verifikasi Tiket Klaim Hadiah Warga */}
        <section className="card space-y-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck size={19} className="text-mid" />
              <h2 className="text-h2 text-deep">Verifikasi klaim hadiah warga</h2>
            </div>
            {pendingVouchers.length > 0 && (
              <span className="rounded-full bg-warn-bg px-2 py-0.5 text-[11px] font-bold text-deep ring-1 ring-inset ring-warn">
                {pendingVouchers.length} menunggu
              </span>
            )}
          </div>
          <p className="text-small text-ink-2">
            Pindai QR tiket <b className="font-mono text-ink">KLAIM-…</b> milik warga atau verifikasi langsung tiket yang masuk di bawah.
          </p>

          {scanning ? (
            <div className="space-y-2">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-card bg-deep">
                <video ref={videoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
                <span className="pointer-events-none absolute left-6 right-6 h-0.5 animate-scan rounded-full bg-light shadow-[0_0_12px_2px_rgba(95,211,188,0.7)]" />
              </div>
              <Button variant="secondary" size="sm" block icon={<X size={16} />} onClick={stopCamera}>
                Tutup kamera
              </Button>
            </div>
          ) : (
            <Button variant="secondary" size="sm" block icon={<Camera size={16} />} onClick={() => void startVerifyCamera()}>
              Pindai QR Tiket Klaim Warga
            </Button>
          )}

          {scanError && (
            <div className="flex items-start gap-2 rounded-input bg-warn-bg p-2.5 text-small text-ink">
              <TriangleAlert size={15} className="mt-0.5 shrink-0 text-warn" />
              <span>{scanError}</span>
            </div>
          )}

          <form onSubmit={handleManualVerify} className="flex gap-2">
            <input
              value={verifyInput}
              onChange={(e) => setVerifyInput(e.target.value.toUpperCase())}
              placeholder="Ketik kode tiket (mis. KLAIM-7F2K)"
              aria-label="Kode tiket klaim warga"
              className="input h-11 flex-1 font-mono text-small uppercase"
            />
            <Button type="submit" size="sm" disabled={!verifyInput.trim()}>
              Verifikasi
            </Button>
          </form>

          {pendingVouchers.length > 0 && (
            <div className="space-y-2 pt-1">
              <p className="text-label text-ink-2">Tiket klaim aktif dari warga</p>
              {pendingVouchers.map((v) => (
                <div key={v.id} className="flex items-center justify-between gap-3 rounded-input border border-line bg-surface p-3">
                  <div className="min-w-0">
                    <p className="truncate text-small font-semibold text-deep">{v.title}</p>
                    <p className="font-mono text-[11px] text-ink-2">
                      {v.code} · {v.cost} poin
                    </p>
                  </div>
                  <Button
                    size="sm"
                    icon={<Check size={15} />}
                    onClick={() => {
                      const res = verifyVoucherClaim(v.code);
                      showToast(res.message);
                    }}
                  >
                    Terima
                  </Button>
                </div>
              ))}
            </div>
          )}

          {verifiedVouchers.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <p className="text-label text-ink-2">Sudah diverifikasi</p>
              {verifiedVouchers.slice(0, 4).map((v) => (
                <div key={v.id} className="flex items-center justify-between gap-2 rounded-input bg-tint/60 px-3 py-2 text-small">
                  <span className="truncate font-medium text-deep">{v.title}</span>
                  <span className="shrink-0 inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-ok">
                    <CheckCircle2 size={13} />
                    {v.code}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 2. Terbitkan Kode / QR Klaim Poin Cepat */}
        <section className="card space-y-3 p-4">
          <div className="flex items-center gap-2">
            <Gift size={18} className="text-mid" />
            <h2 className="text-h2 text-deep">Terbitkan QR poin warga</h2>
          </div>
          <p className="text-small text-ink-2">
            Terbitkan tiket QR klaim poin cepat saat warga menyerahkan obat sisa atau blister kosong di loket apotek.
          </p>
          <div className="space-y-2">
            {QUICK_ISSUE_PRESETS.map((preset) => (
              <div key={preset.label} className="flex items-center justify-between gap-3 rounded-input border border-line p-3">
                <div className="min-w-0">
                  <p className="text-small font-semibold text-ink">{preset.label}</p>
                  <p className="text-[11px] text-ink-2">{preset.desc}</p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const tok = issueManualPointToken({
                      pillar: preset.pillar,
                      points: preset.points,
                      label: `${preset.label} (${OWN_PHARMACY.name})`,
                    });
                    setShownToken(tok);
                    showToast(`Kode ${tok.code} (+${tok.points} poin) diterbitkan`);
                  }}
                >
                  +{preset.points} QR
                </Button>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Daftar Kode Klaim yang Diterbitkan Apotek */}
        <section className="card p-4">
          <h2 className="mb-2.5 text-h2 text-deep">Kode poin terbitan apotek</h2>
          <div className="divide-y divide-line">
            {issuedTokens.slice(0, 8).map((tok) => {
              const claimed = isCodeClaimed(tok.code);
              return (
                <button
                  key={tok.code}
                  type="button"
                  onClick={() => setShownToken(tok)}
                  className="flex w-full items-center gap-3 py-2.5 text-left active:bg-tint"
                >
                  <span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-full', claimed ? 'bg-tint text-ok' : 'bg-tint-2 text-mid')}>
                    {claimed ? <CheckCircle2 size={18} /> : <Ticket size={18} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-small font-medium text-ink">{tok.label}</span>
                    <span className="block font-mono text-[11px] text-ink-2">
                      {tok.code} · +{tok.points} poin · {claimed ? 'Sudah diklaim warga' : `Terbit ${fmtDateShort(tok.date)} ${fmtTime(tok.date)}`}
                    </span>
                  </span>
                  <QrCode size={17} className="shrink-0 text-mid" />
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </Screen>
  );
}
