import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Gift,
  LogIn,
  Package,
  QrCode,
  ScanLine,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { Disclosure } from '../../components/Disclosure';
import { SAMPLE_CLAIM_PHOTOS, type SampleMedicinePhoto } from '../../data/atcRules';
import { COMPARTMENTS, DISPOSAL_REASONS, type Compartment, type DisposalReason } from '../../types';
import { cx } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';
import { WargaHeader } from './WargaLayout';

type BuangMode = 'cepat' | 'berpoin';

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
    scanDropboxPoint,
    loginWarga,
    getWeeklyClaimsForEmail,
    submitPointClaim,
    showToast,
  } = useSisa();

  const [searchParams, setSearchParams] = useSearchParams();
  const [mode, setMode] = useState<BuangMode>(() =>
    searchParams.get('mode') === 'berpoin' || pendingScanDraft ? 'berpoin' : 'cepat',
  );
  const [quickDone, setQuickDone] = useState(false);
  const [expandedComp, setExpandedComp] = useState<Compartment | null>(null);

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

  const handleScanQr = () => {
    scanDropboxPoint({ code: '#00412', name: 'Klinik Kampus UI', kecamatan: 'Beji' });
    setQuickDone(false);
    showToast('Terhubung ke Titik #00412 · Klinik Kampus UI');
  };

  const handleLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    loginWarga(loginName, loginEmail);
    setAntiFraudError(null);
    showToast(`Masuk sebagai ${loginName.trim() || 'Rani Maharani'}`);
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
      showToast('Foto kemasan siap dikirim');
    } catch {
      showToast('Gagal memuat gambar, silakan pilih foto contoh', 'warn');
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
      setAntiFraudError('Silakan masuk terlebih dahulu untuk klaim Poin SISA.');
      return;
    }

    if (!activePhotoUrl) {
      setAntiFraudError('Ambil foto kemasan di depan lubang dropbox atau pilih foto contoh terlebih dahulu.');
      return;
    }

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
      showToast('Klaim ditolak otomatis (maks. 1×/minggu)', 'warn');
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
      <div className="space-y-4 px-4 pb-6 pt-4">
        {/* Bar Pindai QR Titik — ringkas 1 baris */}
        <section className="flex items-center justify-between gap-3 rounded-card bg-sisa-grad px-4 py-3.5 text-white shadow-card">
          <div className="min-w-0">
            <p className="font-heading text-[15px] font-bold leading-snug">
              {scannedDropbox ? scannedDropbox.name : 'Dropbox SISA'}
            </p>
            <p className="text-[12px] text-white/85">
              {scannedDropbox ? `Titik ${scannedDropbox.code} aktif` : 'Ketuk untuk pindai QR titik'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleScanQr}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-btn bg-card px-3.5 text-[13px] font-semibold text-deep shadow-card transition active:scale-[0.98]"
          >
            <QrCode size={15} className="text-mid" aria-hidden="true" />
            {scannedDropbox ? 'Pindai ulang' : 'Pindai QR'}
          </button>
        </section>

        {/* Status klaim terakhir (ringkas 1 baris) */}
        {wargaAccount && latestClaim && (
          <Link
            to="/warga/poin"
            className={cx(
              'card flex items-center gap-3 px-4 py-3 transition hover:border-mid/50',
              latestClaim.status === 'disetujui'
                ? 'border-ok/40 bg-compC-bg/60'
                : latestClaim.status === 'ditolak'
                  ? 'border-compA/40 bg-compA-bg/60'
                  : 'border-warn/40 bg-warn-bg',
            )}
          >
            {latestClaim.status === 'disetujui' ? (
              <CheckCircle2 size={18} className="shrink-0 text-ok" aria-hidden="true" />
            ) : latestClaim.status === 'ditolak' ? (
              <AlertTriangle size={18} className="shrink-0 text-compA" aria-hidden="true" />
            ) : (
              <Clock size={18} className="shrink-0 text-warn" aria-hidden="true" />
            )}
            <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-deep">
              {latestClaim.status === 'disetujui'
                ? 'Terverifikasi, +20 poin'
                : latestClaim.status === 'ditolak'
                  ? 'Klaim terakhir ditolak'
                  : 'Menunggu verifikasi (maks. 1×24 jam)'}
            </span>
            <ChevronRight size={17} className="shrink-0 text-ink-3" aria-hidden="true" />
          </Link>
        )}

        {/* Pilihan 2 Mode */}
        <div role="tablist" aria-label="Pilih mode setor" className="grid grid-cols-2 gap-1.5 rounded-btn bg-tint p-1">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'cepat'}
            onClick={() => {
              setMode('cepat');
              setQuickDone(false);
            }}
            className={cx(
              'min-h-[44px] rounded-input px-3 text-[13px] font-semibold transition',
              mode === 'cepat' ? 'bg-card text-deep shadow-card' : 'text-ink-2',
            )}
          >
            Mode Cepat
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'berpoin'}
            onClick={() => setMode('berpoin')}
            className={cx(
              'min-h-[44px] rounded-input px-3 text-[13px] font-semibold transition',
              mode === 'berpoin' ? 'bg-card text-deep shadow-card' : 'text-ink-2',
            )}
          >
            Mode Berpoin
          </button>
        </div>

        {/* ==================== MODE CEPAT (TANPA LOGIN) ==================== */}
        {mode === 'cepat' && (
          <div className="space-y-3.5">
            {quickDone ? (
              <section className="card space-y-4 p-5 text-center animate-pop">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-compC-bg text-ok">
                  <CheckCircle2 size={30} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-heading text-h1 text-deep">Terima kasih!</h2>
                  <p className="mt-1 text-small text-ink-2">
                    Obat sisa tercatat di <b>{activePoint.name}</b>. Tidak ada data pribadi disimpan.
                  </p>
                </div>
                <div className="space-y-2">
                  <Button variant="gradient" block icon={<Gift size={16} />} onClick={() => setMode('berpoin')}>
                    Login untuk +20 Poin SISA
                  </Button>
                  <Button variant="secondary" size="sm" block onClick={() => setQuickDone(false)}>
                    Buang lagi
                  </Button>
                </div>
              </section>
            ) : (
              <>
                {/* Panduan 3 Kompartemen — ketuk untuk melihat contoh & detail */}
                <section className="space-y-2">
                  <div className="flex items-baseline justify-between px-0.5">
                    <h2 className="font-heading text-[15px] font-semibold text-deep">Pilah ke 3 Lubang</h2>
                    <span className="text-[12px] text-ink-3">Ketuk untuk contoh</span>
                  </div>

                  {(['A', 'B', 'C'] as const).map((key) => {
                    const c = COMPARTMENTS[key];
                    const open = expandedComp === key;
                    return (
                      <div
                        key={key}
                        className="overflow-hidden rounded-card border bg-card transition"
                        style={{ borderColor: open ? c.color : `${c.color}38` }}
                      >
                        <button
                          type="button"
                          aria-expanded={open}
                          onClick={() => setExpandedComp(open ? null : key)}
                          className="flex min-h-[60px] w-full items-center gap-3 px-3.5 py-3 text-left"
                        >
                          <span
                            className="grid h-10 w-10 shrink-0 place-items-center rounded-input font-heading text-[16px] font-bold text-white"
                            style={{ backgroundColor: c.color }}
                          >
                            {key}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block font-heading text-[14px] font-semibold text-deep">
                              {c.shortName}
                            </span>
                            <span className="block truncate text-[12px] text-ink-2">
                              {c.examples.slice(0, 3).join(', ')}
                            </span>
                          </span>
                          <ChevronDown
                            size={18}
                            aria-hidden="true"
                            className={cx('shrink-0 text-ink-3 transition-transform', open && 'rotate-180 text-deep')}
                          />
                        </button>
                        {open && (
                          <div
                            className="border-t px-4 py-3 text-[12.5px] leading-relaxed text-ink-2 animate-fade"
                            style={{ borderColor: `${c.color}25`, backgroundColor: c.softBg }}
                          >
                            <p className="text-deep">{c.description}</p>
                            <p className="mt-1.5">
                              <b>Contoh:</b> {c.examples.join(', ')}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </section>

                <Button
                  variant="gradient"
                  block
                  icon={<CheckCircle2 size={18} />}
                  onClick={() => {
                    if (!scannedDropbox) scanDropboxPoint(activePoint);
                    setQuickDone(true);
                    showToast('Pembuangan selesai · tanpa menyimpan data pribadi');
                  }}
                >
                  Selesai buang
                </Button>

                {/* Pintasan Deteksi Kamera */}
                <Link
                  to="/warga/deteksi"
                  className="card flex min-h-[56px] items-center gap-3 px-4 py-3 transition hover:border-mid"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-input bg-tint text-mid">
                    <ScanLine size={19} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] font-semibold text-deep">Bingung masuk A atau B?</span>
                    <span className="block text-[12px] text-ink-2">Deteksi kemasan pakai kamera</span>
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-ink-3" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        )}

        {/* ==================== MODE BERPOIN (LOGIN OPSIONAL) ==================== */}
        {mode === 'berpoin' && (
          <div className="space-y-3.5">
            {!wargaAccount ? (
              <form onSubmit={handleLoginSubmit} className="card space-y-3.5 p-4">
                <div>
                  <h2 className="font-heading text-[16px] font-semibold text-deep">Masuk untuk +20 Poin</h2>
                  <p className="text-[12.5px] text-ink-2">Gunakan akun simulasi di bawah untuk klaim poin.</p>
                </div>
                <div>
                  <label htmlFor="warga-name" className="mb-1 block text-[13px] font-medium text-deep">
                    Nama
                  </label>
                  <input
                    id="warga-name"
                    type="text"
                    required
                    value={loginName}
                    onChange={(e) => setLoginName(e.target.value)}
                    className="input"
                  />
                </div>
                <div>
                  <label htmlFor="warga-email" className="mb-1 block text-[13px] font-medium text-deep">
                    Email (dummy)
                  </label>
                  <input
                    id="warga-email"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="input"
                  />
                </div>
                <Button type="submit" variant="gradient" block icon={<LogIn size={17} />}>
                  Masuk &amp; Lanjut
                </Button>
              </form>
            ) : (
              <>
                {antiFraudError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-card border border-compA/45 bg-compA-bg p-3.5 text-[13px] text-deep"
                  >
                    <AlertTriangle size={18} className="mt-0.5 shrink-0 text-compA" aria-hidden="true" />
                    <p>{antiFraudError}</p>
                  </div>
                )}

                <form onSubmit={handleSubmitClaim} className="space-y-3.5">
                  {/* Langkah 1: Foto Kemasan */}
                  <section className="card space-y-3 p-4">
                    <h2 className="font-heading text-[14.5px] font-semibold text-deep">
                      1. Foto di depan lubang dropbox
                    </h2>

                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-btn bg-deep px-3 text-[13px] font-semibold text-white transition active:scale-[0.98]">
                        <Camera size={16} aria-hidden="true" />
                        Kamera
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          className="sr-only"
                          onChange={handleFileUpload}
                        />
                      </label>
                      <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-btn border border-mid bg-card px-3 text-[13px] font-semibold text-mid transition hover:bg-tint">
                        <Upload size={16} aria-hidden="true" />
                        Galeri
                        <input type="file" accept="image/*" className="sr-only" onChange={handleFileUpload} />
                      </label>
                    </div>

                    {activePhotoUrl && (
                      <div className="relative overflow-hidden rounded-input border border-mid/40 bg-white">
                        <img
                          src={activePhotoUrl}
                          alt="Pratinjau kemasan obat"
                          className="block h-36 w-full object-contain p-2"
                        />
                        <span className="absolute left-2 top-2 rounded-md bg-deep/90 px-2 py-0.5 font-mono text-[11px] font-bold text-light">
                          {activePoint.code} ✓
                        </span>
                        {pendingScanDraft && !uploadedPhotoUrl && !selectedSample && (
                          <button
                            type="button"
                            onClick={() => setPendingScanDraft(null)}
                            className="absolute right-2 top-2 rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-compA shadow-sm"
                          >
                            Ganti
                          </button>
                        )}
                      </div>
                    )}

                    {/* Foto contoh terlipat rapi jika belum perlu */}
                    <Disclosure
                      title="Pilih foto contoh (tanpa kamera)"
                      badge={selectedSample ? selectedSample.drugName : '4 contoh'}
                      className="border-line/70 shadow-none"
                    >
                      <div className="grid grid-cols-2 gap-2">
                        {SAMPLE_CLAIM_PHOTOS.slice(0, 4).map((sample) => {
                          const picked = selectedSample?.id === sample.id;
                          return (
                            <button
                              key={sample.id}
                              type="button"
                              onClick={() => handlePickSample(sample)}
                              className={cx(
                                'flex min-h-[48px] items-center gap-2 rounded-input border p-2 text-left transition',
                                picked ? 'border-mid bg-tint' : 'border-line bg-surface hover:bg-tint/40',
                              )}
                            >
                              <img
                                src={sample.imageUrl}
                                alt=""
                                className="h-9 w-9 shrink-0 rounded bg-white object-contain p-0.5"
                              />
                              <span className="min-w-0 flex-1 text-[12px]">
                                <span className="block truncate font-semibold text-deep">{sample.drugName}</span>
                                <span className="block text-[11px] text-ink-2">Komp. {sample.compartment}</span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </Disclosure>
                  </section>

                  {/* Langkah 2: Pilih Kompartemen */}
                  <section className="card space-y-2.5 p-4">
                    <h2 className="font-heading text-[14.5px] font-semibold text-deep">2. Pilih kompartemen</h2>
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
                              'flex min-h-[70px] flex-col items-center justify-center rounded-input border-2 p-2 text-center transition',
                              active ? 'shadow-card' : 'border-line bg-card opacity-80',
                            )}
                            style={active ? { borderColor: c.color, backgroundColor: c.softBg } : undefined}
                          >
                            <span
                              className="grid h-7 w-7 place-items-center rounded-full font-heading text-[13px] font-bold text-white"
                              style={{ backgroundColor: c.color }}
                            >
                              {key}
                            </span>
                            <span className="mt-1 text-[11.5px] font-semibold text-deep">
                              {key === 'A' ? 'Antibiotik' : key === 'B' ? 'Obat Lain' : 'Dus/Brosur'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Langkah 3: Alasan Opsional (terlipat agar rapi, langsung tampil pilihan bila dibuka) */}
                  <Disclosure
                    title="3. Alasan pembuangan"
                    subtitle={reason ? `Dipilih: ${reason}` : 'Opsional · Anonim'}
                  >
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
                  </Disclosure>

                  <Button type="submit" variant="gradient" block icon={<Package size={17} />}>
                    Kirim Klaim (+20 Poin)
                  </Button>
                </form>

                {/* Aturan Anti-Fraud ringkas di menu lipat */}
                <Disclosure
                  title="Aturan Poin & Anti-Fraud"
                  badge={`Minggu ini: ${weeklyClaims.length}/1`}
                  icon={<ShieldCheck size={18} className="text-mid" aria-hidden="true" />}
                >
                  <ul className="list-disc space-y-1.5 pl-4 text-[12.5px] text-ink-2">
                    <li>+20 poin per transaksi terverifikasi (bukan per butir obat).</li>
                    <li>Maksimal 1 klaim per minggu per akun.</li>
                    <li>Foto wajib memperlihatkan kemasan dan kode titik {activePoint.code}.</li>
                  </ul>
                </Disclosure>
              </>
            )}
          </div>
        )}
      </div>
    </Screen>
  );
}
