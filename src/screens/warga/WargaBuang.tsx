import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  FileText,
  Gift,
  LogIn,
  LogOut,
  Package,
  Pill,
  QrCode,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { SAMPLE_CLAIM_PHOTOS, type SampleMedicinePhoto } from '../../data/atcRules';
import { COMPARTMENTS, DISPOSAL_REASONS, type Compartment, type DisposalReason } from '../../types';
import { cx } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';
import { WargaHeader } from './WargaLayout';

type BuangMode = 'cepat' | 'berpoin';

const COMP_ICONS: Record<Compartment, typeof ShieldAlert> = {
  A: ShieldAlert,
  B: Pill,
  C: FileText,
};

/** Kompres gambar unggahan agar ringan disimpan di localStorage peramban. */
function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca foto'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Berkas gambar tidak valid'));
      img.onload = () => {
        const maxSide = 480;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function WargaBuang() {
  const {
    wargaAccount,
    scannedDropbox,
    pendingScanDraft,
    setPendingScanDraft,
    claims,
    wargaPointsBalance,
    scanDropboxPoint,
    loginWarga,
    logoutWarga,
    getWeeklyClaimsForEmail,
    submitPointClaim,
    showToast,
  } = useSisa();

  const [searchParams, setSearchParams] = useSearchParams();
  const [mode, setMode] = useState<BuangMode>(() =>
    searchParams.get('mode') === 'berpoin' || pendingScanDraft ? 'berpoin' : 'cepat',
  );
  const [quickDone, setQuickDone] = useState(false);

  // Form login dummy opsional
  const [loginName, setLoginName] = useState('Rani Maharani');
  const [loginEmail, setLoginEmail] = useState('rani.ui@contoh.id');

  // Form Mode Berpoin (3 langkah)
  const [selectedSample, setSelectedSample] = useState<SampleMedicinePhoto | null>(null);
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [compartment, setCompartment] = useState<Compartment>('A');
  const [reason, setReason] = useState<DisposalReason | ''>('');
  const [antiFraudError, setAntiFraudError] = useState<string | null>(null);

  // Terapkan draf otomatis bila warga datang dari menu Deteksi Obat Kamera
  useEffect(() => {
    if (searchParams.get('mode') === 'berpoin') {
      setMode('berpoin');
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (!pendingScanDraft) return;
    setMode('berpoin');
    setCompartment(pendingScanDraft.compartment);
    setSelectedSample(null);
    setUploadedPhotoUrl(null);
    setUploadedFileName('');
    setAntiFraudError(null);
  }, [pendingScanDraft]);

  const activePoint = scannedDropbox ?? { code: '#00412', name: 'Klinik Kampus UI', kecamatan: 'Beji' };

  const myClaims = wargaAccount
    ? claims.filter((c) => c.accountEmail.toLowerCase() === wargaAccount.email.toLowerCase())
    : [];
  const latestClaim = myClaims[0] ?? null;
  const weeklyClaims = wargaAccount ? getWeeklyClaimsForEmail(wargaAccount.email) : [];
  const weeklyQuotaUsed = weeklyClaims.length >= 1;

  const handleScanQr = () => {
    scanDropboxPoint({ code: '#00412', name: 'Klinik Kampus UI', kecamatan: 'Beji' });
    setQuickDone(false);
    showToast('QR terverifikasi: Titik #00412 · Klinik Kampus UI');
  };

  const handleLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    loginWarga(loginName, loginEmail);
    setAntiFraudError(null);
    showToast(`Masuk sebagai ${loginName.trim() || 'Rani Maharani'} (simulasi)`);
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setPendingScanDraft(null);
      setUploadedPhotoUrl(dataUrl);
      setUploadedFileName(file.name);
      setSelectedSample(null);
      setAntiFraudError(null);
      showToast('Foto kemasan di depan dropbox berhasil dimuat');
    } catch {
      showToast('Gagal memuat gambar, silakan gunakan foto contoh', 'warn');
    }
  };

  const handlePickSample = (sample: SampleMedicinePhoto) => {
    setPendingScanDraft(null);
    setSelectedSample(sample);
    setUploadedPhotoUrl(null);
    setUploadedFileName('');
    setCompartment(sample.compartment);
    setAntiFraudError(null);
  };

  const activePhotoUrl = uploadedPhotoUrl ?? selectedSample?.imageUrl ?? pendingScanDraft?.photoUrl ?? null;

  const handleSubmitClaim = (e: FormEvent) => {
    e.preventDefault();
    setAntiFraudError(null);

    if (!wargaAccount) {
      setAntiFraudError('Silakan login terlebih dahulu untuk mengirim klaim Poin SISA.');
      return;
    }

    if (!activePhotoUrl) {
      setAntiFraudError('Langkah 1 wajib diisi: ambil foto kemasan di depan lubang dropbox atau pilih foto contoh.');
      return;
    }

    // Pastikan titik QR aktif tercatat
    if (!scannedDropbox) {
      scanDropboxPoint(activePoint);
    }

    const fallbackOcr =
      compartment === 'A'
        ? { drug: 'Amoksisilin 500 mg', active: 'Amoksisilin', atc: 'J01CA04', risk: 'Tinggi' as const, rec: 'A' as const }
        : compartment === 'B'
          ? { drug: 'Parasetamol 500 mg', active: 'Parasetamol', atc: 'N02BE01', risk: 'Rendah' as const, rec: 'B' as const }
          : { drug: 'Dus & Brosur Obat', active: 'Kemasan sekunder kertas', atc: 'NON-ATC', risk: 'Non-B3' as const, rec: 'C' as const };

    const res = submitPointClaim({
      pointCode: activePoint.code,
      pointName: activePoint.name,
      kecamatan: activePoint.kecamatan,
      compartment,
      reason: reason || undefined,
      photoUrl: activePhotoUrl,
      photoLabel: selectedSample
        ? `${selectedSample.drugName} di depan dropbox ${activePoint.code}`
        : pendingScanDraft
          ? pendingScanDraft.photoLabel
          : `Foto kamera (${uploadedFileName || 'kemasan'}) di depan dropbox ${activePoint.code}`,
      aiDetectedDrug: selectedSample?.drugName ?? pendingScanDraft?.drugName ?? fallbackOcr.drug,
      aiActiveIngredient: selectedSample?.activeIngredient ?? pendingScanDraft?.activeIngredient ?? fallbackOcr.active,
      atcCode: selectedSample?.atcCode ?? pendingScanDraft?.atcCode ?? fallbackOcr.atc,
      riskLevel: selectedSample?.risk ?? pendingScanDraft?.risk ?? fallbackOcr.risk,
      recommendedCompartment: selectedSample?.compartment ?? pendingScanDraft?.compartment ?? fallbackOcr.rec,
      pointCodeVisible: true,
    });

    if (!res.ok) {
      setAntiFraudError(res.message);
      showToast('Klaim ditolak otomatis (batas 1×/minggu)', 'warn');
      return;
    }

    showToast(res.message);
    setPendingScanDraft(null);
    setSelectedSample(null);
    setUploadedPhotoUrl(null);
    setUploadedFileName('');
    setReason('');
  };

  return (
    <Screen nav="warga" header={<WargaHeader />}>
      <div className="space-y-3.5 px-4 pb-6 pt-3.5">
        {/* Kartu Pindai QR Dropbox — rapi tanpa teks terhimpit */}
        <section className="rounded-card bg-sisa-grad p-4 text-white shadow-card">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.7px] text-light">
                {scannedDropbox ? 'Dropbox Terhubung ✓' : 'Setor Mandiri via QR Dropbox'}
              </p>
              <p className="mt-0.5 font-heading text-[16px] font-bold leading-snug">
                {scannedDropbox ? `${scannedDropbox.name} · Titik ${scannedDropbox.code}` : 'Pindai stiker QR di dropbox'}
              </p>
              <p className="mt-0.5 text-[12px] text-white/85">
                {scannedDropbox
                  ? 'Lubang satu arah · 3 kompartemen A / B / C siap dipakai.'
                  : 'Aktifkan Titik #00412 (Klinik Kampus UI) dalam 1 ketukan.'}
              </p>
            </div>
            <QrCode size={26} className="shrink-0 text-light/90" aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={handleScanQr}
            className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-btn bg-card px-4 text-[13px] font-semibold text-deep shadow-card transition active:scale-[0.98]"
          >
            <QrCode size={16} className="text-mid" aria-hidden="true" />
            {scannedDropbox ? 'Pindai Ulang QR Titik (#00412)' : 'Pindai QR titik'}
          </button>
        </section>

        {/* Status klaim terakhir jika sudah login */}
        {wargaAccount && latestClaim && (
          <section
            className={cx(
              'card flex items-start gap-2.5 p-3',
              latestClaim.status === 'disetujui'
                ? 'border-ok/50 bg-compC-bg/70'
                : latestClaim.status === 'ditolak'
                  ? 'border-compA/50 bg-compA-bg/70'
                  : 'border-warn/50 bg-warn-bg',
            )}
          >
            {latestClaim.status === 'disetujui' ? (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-ok" aria-hidden="true" />
            ) : latestClaim.status === 'ditolak' ? (
              <AlertTriangle size={18} className="mt-0.5 shrink-0 text-compA" aria-hidden="true" />
            ) : (
              <Clock size={18} className="mt-0.5 shrink-0 text-warn" aria-hidden="true" />
            )}
            <div className="min-w-0 flex-1 text-[12px]">
              <p className="font-semibold text-deep">
                {latestClaim.status === 'disetujui'
                  ? 'Terverifikasi, +20 poin'
                  : latestClaim.status === 'ditolak'
                    ? `Klaim ditolak: ${latestClaim.rejectionReason ?? 'Tidak memenuhi syarat'}`
                    : 'Menunggu verifikasi tim farmasi (maks. 1x24 jam)'}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-2">
                Titik {latestClaim.pointCode} · Kompartemen {latestClaim.compartment} · {latestClaim.aiDetectedDrug}
              </p>
            </div>
            <Link to="/warga/poin" className="shrink-0 text-[11px] font-semibold text-mid underline">
              Lihat Poin
            </Link>
          </section>
        )}

        {/* Pilihan 2 Mode: Mode Cepat (tanpa login) vs Mode Berpoin (login) */}
        <div role="tablist" aria-label="Pilih mode setor obat sisa" className="grid grid-cols-2 gap-1.5 rounded-btn bg-tint p-1">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'cepat'}
            onClick={() => {
              setMode('cepat');
              setQuickDone(false);
            }}
            className={cx(
              'min-h-[44px] rounded-input px-2.5 text-[12px] font-semibold transition',
              mode === 'cepat' ? 'bg-card text-deep shadow-card' : 'text-ink-2 hover:text-deep',
            )}
          >
            Mode Cepat (tanpa login)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'berpoin'}
            onClick={() => setMode('berpoin')}
            className={cx(
              'min-h-[44px] rounded-input px-2.5 text-[12px] font-semibold transition',
              mode === 'berpoin' ? 'bg-card text-deep shadow-card' : 'text-ink-2 hover:text-deep',
            )}
          >
            Mode Berpoin (login)
          </button>
        </div>

        {/* ==================== MODE CEPAT (TANPA LOGIN) ==================== */}
        {mode === 'cepat' && (
          <div className="space-y-3">
            {quickDone ? (
              <section className="card space-y-3.5 p-5 text-center animate-pop">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-compC-bg text-ok">
                  <CheckCircle2 size={32} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-heading text-h1 text-deep">Terima kasih!</h2>
                  <p className="mt-1 text-small text-ink-2">
                    Obat sisa Anda di <b>{activePoint.name} ({activePoint.code})</b> telah masuk ke jalur pemilahan
                    aman.
                  </p>
                </div>
                <div className="rounded-input bg-surface px-3 py-2 text-[12px] text-ink-2">
                  <ShieldCheck size={14} className="mr-1 inline text-mid" aria-hidden="true" />
                  Mode Cepat selesai — <b>tidak ada data pribadi yang disimpan</b>.
                </div>
                <div className="rounded-input border border-mid/25 bg-tint/60 p-3 text-left">
                  <p className="text-[12px] font-semibold text-deep">Ingin kumpulkan Poin SISA?</p>
                  <p className="mt-0.5 text-[11px] text-ink-2">
                    Login opsional untuk foto kemasan di depan lubang dropbox (+20 poin/transaksi, maks. 1×/minggu,
                    tukar voucher mitra).
                  </p>
                  <Button
                    variant="gradient"
                    size="sm"
                    block
                    className="mt-2.5"
                    icon={<Gift size={15} />}
                    onClick={() => setMode('berpoin')}
                  >
                    Coba Mode Berpoin (Login Opsional)
                  </Button>
                </div>
                <Button variant="secondary" size="sm" block onClick={() => setQuickDone(false)}>
                  Buang obat sisa lagi
                </Button>
              </section>
            ) : (
              <>
                <section className="card space-y-2.5 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-heading text-[15px] font-semibold text-deep">Panduan pemilahan A / B / C</h2>
                    <span className="rounded-full bg-tint px-2 py-0.5 text-[10px] font-semibold text-mid">
                      Tanpa login
                    </span>
                  </div>
                  <p className="text-[12px] text-ink-2">
                    Masukkan obat sisa ke lubang satu arah sesuai warna kompartemen di dropbox {activePoint.code}:
                  </p>

                  <div className="space-y-2">
                    {(['A', 'B', 'C'] as const).map((key) => {
                      const c = COMPARTMENTS[key];
                      const Icon = COMP_ICONS[key];
                      return (
                        <div
                          key={key}
                          className="flex items-start gap-3 rounded-input border p-3"
                          style={{ borderColor: `${c.color}45`, backgroundColor: c.softBg }}
                        >
                          <span
                            className="grid h-10 w-10 shrink-0 place-items-center rounded-input font-heading text-[15px] font-bold text-white shadow-sm"
                            style={{ backgroundColor: c.color }}
                          >
                            {key}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="flex items-center gap-1.5 text-[13px] font-semibold text-deep">
                              <Icon size={14} style={{ color: c.color }} aria-hidden="true" />
                              {c.shortName}
                            </p>
                            <p className="mt-0.5 text-[12px] text-ink-2">
                              Contoh: <b className="font-medium text-ink">{c.examples.join(', ')}</b>
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <Button
                    variant="gradient"
                    block
                    icon={<CheckCircle2 size={18} />}
                    onClick={() => {
                      if (!scannedDropbox) scanDropboxPoint(activePoint);
                      setQuickDone(true);
                      showToast('Terima kasih! Pembuangan selesai tanpa menyimpan data pribadi.');
                    }}
                  >
                    Selesai buang
                  </Button>
                </section>

                {/* Pintasan Deteksi Obat Pakai Kamera */}
                <Link
                  to="/warga/deteksi"
                  className="card flex items-center gap-3 border-mid/35 bg-card p-3.5 transition hover:border-mid hover:bg-tint/40"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-input bg-tint text-mid">
                    <ScanLine size={20} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-deep">Bingung obat masuk A atau B?</p>
                    <p className="text-[11.5px] text-ink-2">
                      Pindai kemasan dengan kamera AI untuk cek kode ATC &amp; kompartemen.
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-mid px-2.5 py-1 text-[11px] font-semibold text-white">
                    Deteksi
                  </span>
                </Link>

                {/* Ajakan ringkas Mode Berpoin */}
                <section className="card space-y-2.5 border-mid/30 bg-tint/45 p-3.5">
                  <div>
                    <p className="flex items-center gap-1.5 text-[13px] font-semibold text-deep">
                      <Sparkles size={14} className="text-mid" aria-hidden="true" />
                      Ingin dapat +20 Poin SISA?
                    </p>
                    <p className="mt-0.5 text-[12px] text-ink-2">
                      Gunakan Mode Berpoin: ambil foto kemasan di depan lubang dropbox (verifikasi maks. 1×24 jam).
                    </p>
                  </div>
                  <Button size="sm" variant="dark" block icon={<Camera size={15} />} onClick={() => setMode('berpoin')}>
                    Ambil foto · Mode Berpoin
                  </Button>
                </section>
              </>
            )}
          </div>
        )}

        {/* ==================== MODE BERPOIN (LOGIN OPSIONAL) ==================== */}
        {mode === 'berpoin' && (
          <div className="space-y-3">
            {/* Panel Akun / Login Opsional */}
            {!wargaAccount ? (
              <section className="card space-y-3 p-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-[15px] font-semibold text-deep">Masuk untuk Poin SISA</h2>
                  <span className="rounded-full bg-tint px-2 py-0.5 text-[10px] font-semibold text-mid">Opsional</span>
                </div>
                <p className="text-[12px] text-ink-2">
                  Simulasi login dengan nama &amp; email dummy (bukan akun asli) untuk melacak verifikasi poin dan batas
                  anti-fraud 1 klaim/minggu.
                </p>

                <form onSubmit={handleLoginSubmit} className="space-y-2.5">
                  <div>
                    <label htmlFor="warga-name" className="mb-1 block text-[12px] font-medium text-deep">
                      Nama (simulasi)
                    </label>
                    <input
                      id="warga-name"
                      name="name"
                      type="text"
                      required
                      value={loginName}
                      onChange={(e) => setLoginName(e.target.value)}
                      className="input"
                    />
                  </div>
                  <div>
                    <label htmlFor="warga-email" className="mb-1 block text-[12px] font-medium text-deep">
                      Email (dummy)
                    </label>
                    <input
                      id="warga-email"
                      name="email"
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="input"
                    />
                  </div>
                  <Button type="submit" variant="gradient" block icon={<LogIn size={17} />}>
                    Masuk &amp; Lanjut Mode Berpoin
                  </Button>
                </form>
              </section>
            ) : (
              <>
                {/* Bar Akun Aktif & Saldo */}
                <div className="card flex items-center justify-between gap-2 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-deep">{wargaAccount.name}</p>
                    <p className="truncate text-[11px] text-ink-2">
                      {wargaAccount.email} · Saldo <b className="text-mid">{wargaPointsBalance} poin</b>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      logoutWarga();
                      showToast('Keluar dari akun simulasi');
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-btn border border-line px-2.5 text-[11px] font-semibold text-ink-2 hover:bg-tint"
                  >
                    <LogOut size={13} aria-hidden="true" />
                    Keluar
                  </button>
                </div>

                {/* Aturan Anti-Fraud */}
                <section className="rounded-card border border-mid/30 bg-tint/55 p-3 text-[11px] text-ink">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-deep">Aturan Anti-Fraud Poin SISA</p>
                    <span
                      className={cx(
                        'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                        weeklyQuotaUsed ? 'bg-compA-bg text-compA' : 'bg-compC-bg text-ok',
                      )}
                    >
                      Klaim minggu ini: {weeklyClaims.length}/1
                    </span>
                  </div>
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-ink-2">
                    <li>Poin diberikan <b>per transaksi</b> (+20 poin), bukan per butir obat.</li>
                    <li>Maksimal <b>1 klaim per minggu per akun</b>.</li>
                    <li>Foto wajib memperlihatkan kemasan tepat di depan lubang dropbox dengan <b>kode titik terlihat</b>.</li>
                  </ul>
                </section>

                {/* Alert penolakan otomatis / validasi */}
                {antiFraudError && (
                  <div role="alert" className="flex items-start gap-2.5 rounded-card border border-compA/50 bg-compA-bg p-3 text-[12px] text-deep">
                    <AlertTriangle size={18} className="mt-0.5 shrink-0 text-compA" aria-hidden="true" />
                    <div>
                      <p className="font-semibold text-compA">Klaim Ditolak Otomatis</p>
                      <p className="mt-0.5 text-ink">{antiFraudError}</p>
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmitClaim} className="space-y-3">
                  {/* Langkah 1: Foto Kemasan */}
                  <section className="card space-y-2.5 p-3.5">
                    <div className="flex items-center justify-between">
                      <h2 className="font-heading text-[14px] font-semibold text-deep">
                        Langkah 1 · Foto di depan lubang dropbox
                      </h2>
                      <span className="rounded-full bg-tint px-2 py-0.5 text-[10px] font-semibold text-mid">Wajib</span>
                    </div>
                    <p className="text-[12px] text-ink-2">
                      Arahkan kemasan tepat di depan lubang dropbox agar stiker kode titik <b>{activePoint.code}</b> terlihat.
                    </p>

                    <div className="grid grid-cols-2 gap-2">
                      <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-btn bg-deep px-3 text-[12px] font-semibold text-white transition active:scale-[0.98]">
                        <Camera size={15} aria-hidden="true" />
                        Ambil foto
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          className="sr-only"
                          onChange={handleFileUpload}
                        />
                      </label>
                      <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-btn border border-mid bg-card px-3 text-[12px] font-semibold text-mid transition hover:bg-tint">
                        <Upload size={15} aria-hidden="true" />
                        Unggah berkas
                        <input type="file" accept="image/*" className="sr-only" onChange={handleFileUpload} />
                      </label>
                    </div>

                    {/* Pratinjau foto + stiker kode titik */}
                    {activePhotoUrl && (
                      <div className="space-y-1.5">
                        {pendingScanDraft && !uploadedPhotoUrl && !selectedSample && (
                          <div className="flex items-center justify-between gap-2 rounded-input bg-compC-bg px-2.5 py-1.5 text-[11px] font-semibold text-compC">
                            <span className="truncate">
                              Diisi otomatis dari Deteksi Kamera: {pendingScanDraft.drugName} ({pendingScanDraft.atcCode})
                            </span>
                            <button
                              type="button"
                              onClick={() => setPendingScanDraft(null)}
                              className="shrink-0 underline"
                            >
                              Hapus
                            </button>
                          </div>
                        )}
                        <div className="relative overflow-hidden rounded-input border border-mid/40 bg-surface">
                          <img
                            src={activePhotoUrl}
                            alt="Pratinjau kemasan obat di depan dropbox"
                            className="block h-36 w-full object-contain bg-white p-2"
                          />
                          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-deep/90 px-2 py-1 font-mono text-[10px] font-bold text-light">
                            <QrCode size={11} aria-hidden="true" />
                            STIKER TITIK {activePoint.code} ✓
                          </span>
                          <span className="absolute bottom-2 right-2 rounded-md bg-white/95 px-2 py-0.5 text-[10px] font-medium text-deep shadow-sm">
                            {selectedSample
                              ? selectedSample.drugName
                              : pendingScanDraft
                                ? pendingScanDraft.drugName
                                : uploadedFileName || 'Foto kamera'}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Gambar contoh bila tidak ada kamera */}
                    <div>
                      <p className="mb-1.5 text-[11px] font-medium text-ink-2">
                        Atau pilih foto contoh (simulasi tanpa kamera):
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {SAMPLE_CLAIM_PHOTOS.slice(0, 4).map((sample) => {
                          const picked = selectedSample?.id === sample.id;
                          return (
                            <button
                              key={sample.id}
                              type="button"
                              onClick={() => handlePickSample(sample)}
                              className={cx(
                                'flex min-h-[44px] items-center gap-2 rounded-input border p-2 text-left transition',
                                picked
                                  ? 'border-mid bg-tint ring-1 ring-mid'
                                  : 'border-line bg-surface hover:bg-tint/40',
                              )}
                            >
                              <img
                                src={sample.imageUrl}
                                alt=""
                                className="h-9 w-9 shrink-0 rounded-md bg-white object-contain p-0.5"
                              />
                              <span className="min-w-0 flex-1 text-[11px] leading-tight">
                                <span className="block truncate font-semibold text-deep">{sample.drugName}</span>
                                <span className="block truncate text-[10px] text-ink-2">Komp. {sample.compartment}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </section>

                  {/* Langkah 2: Pilih Kompartemen */}
                  <section className="card space-y-2.5 p-3.5">
                    <h2 className="font-heading text-[14px] font-semibold text-deep">
                      Langkah 2 · Pilih kompartemen yang dipakai
                    </h2>
                    <div className="grid grid-cols-3 gap-2">
                      {(['A', 'B', 'C'] as const).map((key) => {
                        const c = COMPARTMENTS[key];
                        const active = compartment === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setCompartment(key)}
                            aria-pressed={active}
                            className={cx(
                              'flex min-h-[72px] flex-col items-center justify-center rounded-input border-2 p-2 text-center transition',
                              active ? 'shadow-card' : 'border-line bg-card opacity-85 hover:opacity-100',
                            )}
                            style={
                              active
                                ? { borderColor: c.color, backgroundColor: c.softBg }
                                : undefined
                            }
                          >
                            <span
                              className="grid h-7 w-7 place-items-center rounded-full font-heading text-[13px] font-bold text-white"
                              style={{ backgroundColor: c.color }}
                            >
                              {key}
                            </span>
                            <span className="mt-1 text-[11px] font-semibold leading-tight text-deep">
                              {key === 'A' ? 'Antibiotik / Hormon' : key === 'B' ? 'Obat Lain' : 'Dus & Brosur'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Langkah 3: Alasan Pembuangan Opsional */}
                  <section className="card space-y-2.5 p-3.5">
                    <div className="flex items-center justify-between">
                      <h2 className="font-heading text-[14px] font-semibold text-deep">
                        Langkah 3 · Alasan pembuangan
                      </h2>
                      <span className="text-[11px] text-ink-2">Opsional · Anonim</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {DISPOSAL_REASONS.map((r) => {
                        const picked = reason === r;
                        return (
                          <button
                            key={r}
                            type="button"
                            onClick={() => setReason(picked ? '' : r)}
                            aria-pressed={picked}
                            className={cx('chip', picked ? 'chip-on' : 'chip-off')}
                          >
                            {r}
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <Button type="submit" variant="gradient" block icon={<Package size={17} />}>
                    Kirim untuk Verifikasi (+20 Poin)
                  </Button>
                </form>
              </>
            )}
          </div>
        )}
      </div>
    </Screen>
  );
}
