import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Box,
  Camera,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Gift,
  Grid2x2,
  KeyRound,
  MapPin,
  Pill,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  SwitchCamera,
  Upload,
  X,
} from 'lucide-react';
import { Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { Disclosure } from '../../components/Disclosure';
import { ModalDialog } from '../../components/ModalDialog';
import { classifyByAtc } from '../../data/atcRules';
import { INDONESIAN_MEDICINES } from '../../data/indonesianMedicines';
import { REAL_MEDICINE_IMAGES, type RealMedicineImageEntry } from '../../data/medicineImages';
import { cx } from '../../lib/format';
import {
  analyzeMedicinePhoto,
  buildDetectionFromEntry,
  buildSecondaryPackagingResult,
  getSavedVisionApiKey,
  searchMedicinesForWarga,
  setSavedVisionApiKey,
  type DetectionMethod,
  type MedicineSearchHit,
  type WargaDetectionResult,
} from '../../lib/medicineDetector';
import { useSisa } from '../../store/SisaContext';
import { COMPARTMENTS, type Compartment } from '../../types';
import { WargaHeader } from './WargaLayout';

type Phase = 'idle' | 'scanning' | 'result';

const CURATED_SAMPLE_SLUGS = ['amoxsan', 'ciprofloxacin', 'microgynon', 'dexamethasone', 'sanmol', 'mixagrip'];

const METHOD_LABEL: Record<DetectionMethod, string> = {
  'vision-ai': 'AI Vision + Tabel ATC',
  'visual-match': 'Visual + Tabel ATC',
  'ocr-lokal': 'OCR + Tabel ATC',
  'foto-contoh': 'Foto Contoh + Tabel ATC',
  'pencarian-manual': 'Kamus Obat + Tabel ATC',
  'kemasan-sekunder': 'Kemasan Sekunder',
};

const COMP_ICON: Record<Compartment, typeof ShieldAlert> = {
  A: ShieldAlert,
  B: Pill,
  C: FileText,
};

export default function WargaDeteksi() {
  const nav = useNavigate();
  const { scannedDropbox, setPendingScanDraft, showToast } = useSisa();

  const [phase, setPhase] = useState<Phase>('idle');
  const [scanStatus, setScanStatus] = useState('Membaca kemasan obat…');
  const [previewDuringScan, setPreviewDuringScan] = useState<string | null>(null);
  const [result, setResult] = useState<WargaDetectionResult | null>(null);

  // Kamera langsung
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Pengaturan opsional AI Vision
  const [visionKey, setVisionKey] = useState(() => getSavedVisionApiKey());
  const [visionModalOpen, setVisionModalOpen] = useState(false);
  const [visionDraftKey, setVisionDraftKey] = useState(() => getSavedVisionApiKey());
  const [showKeyText, setShowKeyText] = useState(false);

  // Pencarian & katalog 87 foto
  const [searchQuery, setSearchQuery] = useState('');
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [catalogQuery, setCatalogQuery] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanJobRef = useRef(0);
  const sampleTimerRef = useRef<number | undefined>(undefined);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
    setCameraOn(false);
  }, []);

  useEffect(
    () => () => {
      scanJobRef.current += 1;
      window.clearTimeout(sampleTimerRef.current);
      stopCamera();
    },
    [stopCamera],
  );

  useEffect(() => {
    if (cameraOn && streamRef.current && videoRef.current && videoRef.current.srcObject !== streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => {});
    }
  }, [cameraOn, cameraReady]);

  const openCamera = useCallback(
    async (nextFacing: 'environment' | 'user' = facingMode) => {
      stopCamera();
      setCameraError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Browser tidak mendukung kamera langsung. Gunakan tombol Galeri / Kamera HP.');
        return;
      }
      setCameraOn(true);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: nextFacing }, width: { ideal: 1280 }, height: { ideal: 860 } },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraReady(true);
      } catch {
        setCameraOn(false);
        setCameraError('Izin kamera belum aktif. Gunakan Galeri / Kamera HP atau Foto Contoh.');
      }
    },
    [facingMode, stopCamera],
  );

  const toggleFacing = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    if (cameraOn) void openCamera(next);
  };

  const runRealAnalysis = useCallback(
    async (input: Blob | HTMLCanvasElement, tempPreview: string | null, fileName = '') => {
      stopCamera();
      const jobId = ++scanJobRef.current;
      window.clearTimeout(sampleTimerRef.current);
      setPreviewDuringScan(tempPreview);
      setScanStatus('Membaca kemasan obat…');
      setPhase('scanning');

      try {
        const detected = await analyzeMedicinePhoto(
          input,
          (msg) => {
            if (scanJobRef.current === jobId) setScanStatus(msg);
          },
          fileName,
        );
        if (scanJobRef.current !== jobId) return;
        setResult(detected);
        setPhase('result');
        if (detected.visionFallbackNote) {
          showToast(detected.visionFallbackNote, 'warn');
        } else if (detected.recognized) {
          showToast(`${detected.drugName} → Kompartemen ${detected.compartment}`);
        } else {
          showToast('Teks kurang jelas — pilih nama obat manual', 'warn');
        }
      } catch {
        if (scanJobRef.current !== jobId) return;
        showToast('Gagal memproses foto, silakan coba lagi', 'warn');
        setPhase('idle');
      } finally {
        if (tempPreview && tempPreview.startsWith('blob:')) {
          URL.revokeObjectURL(tempPreview);
        }
      }
    },
    [showToast, stopCamera],
  );

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    const canvas = document.createElement('canvas');
    const maxDim = 1150;
    const scale =
      Math.max(video.videoWidth, video.videoHeight) > maxDim
        ? maxDim / Math.max(video.videoWidth, video.videoHeight)
        : 1;
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);

    const preview = canvas.toDataURL('image/jpeg', 0.72);
    void runRealAnalysis(canvas, preview);
  };

  const handleFilePicked = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const preview = URL.createObjectURL(file);
    void runRealAnalysis(file, preview, file.name);
  };

  const handlePickSampleImage = (item: RealMedicineImageEntry) => {
    stopCamera();
    setCatalogOpen(false);
    const entry = INDONESIAN_MEDICINES.find((m) => m.id === item.dictId);
    if (!entry) return;
    const jobId = ++scanJobRef.current;
    setPreviewDuringScan(item.url);
    setScanStatus('Mencocokkan kode ATC…');
    setPhase('scanning');

    window.clearTimeout(sampleTimerRef.current);
    sampleTimerRef.current = window.setTimeout(() => {
      if (scanJobRef.current !== jobId) return;
      const detected = buildDetectionFromEntry(entry, {
        tradeName: item.tradeName,
        previewDataUrl: item.url,
        method: 'foto-contoh',
        confidence: 'tinggi',
      });
      setResult(detected);
      setPhase('result');
      showToast(`${detected.drugName} → Kompartemen ${detected.compartment}`);
    }, 450);
  };

  const handleSelectSearchHit = (hit: MedicineSearchHit, keepCurrentPhoto = false) => {
    stopCamera();
    const detected = buildDetectionFromEntry(hit.entry, {
      tradeName: hit.tradeName,
      previewDataUrl: keepCurrentPhoto && result?.previewDataUrl ? result.previewDataUrl : hit.sampleImageUrl,
      method: 'pencarian-manual',
      confidence: 'tinggi',
    });
    setResult(detected);
    setSearchQuery('');
    setPhase('result');
    showToast(`${detected.drugName} → Kompartemen ${detected.compartment}`);
  };

  const handleSelectSecondaryOnly = (keepCurrentPhoto = false) => {
    stopCamera();
    const detected = buildSecondaryPackagingResult(
      keepCurrentPhoto && result?.previewDataUrl ? result.previewDataUrl : undefined,
    );
    setResult(detected);
    setPhase('result');
    showToast('Dus & brosur → Kompartemen C');
  };

  const handleUseForPointsClaim = () => {
    if (!result) return;
    const activePointCode = scannedDropbox?.code ?? '#00412';
    setPendingScanDraft({
      photoUrl: result.previewDataUrl,
      photoLabel: `${result.drugName} di depan dropbox ${activePointCode}`,
      drugName: result.recognized ? result.drugName : 'Kemasan obat terpindai',
      activeIngredient: result.recognized ? result.activeIngredient : 'Perlu verifikasi farmasi',
      atcCode: result.recognized ? result.atcCode : 'PERLU CEK',
      risk: result.risk,
      compartment: result.compartment,
    });
    showToast('Foto disiapkan di Mode Berpoin (+20 poin)');
    nav('/warga?mode=berpoin');
  };

  const openVisionModal = () => {
    setVisionDraftKey(visionKey);
    setShowKeyText(false);
    setVisionModalOpen(true);
  };

  const handleSaveVisionKey = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = visionDraftKey.trim();
    setSavedVisionApiKey(cleaned);
    setVisionKey(cleaned);
    setVisionModalOpen(false);
    showToast(cleaned ? 'AI Vision (Gemini) aktif' : 'Mode OCR Lokal aktif');
  };

  const handleDisableVision = () => {
    setSavedVisionApiKey('');
    setVisionKey('');
    setVisionDraftKey('');
    setVisionModalOpen(false);
    showToast('Kembali ke OCR Lokal gratis');
  };

  const resetScanner = () => {
    scanJobRef.current += 1;
    window.clearTimeout(sampleTimerRef.current);
    stopCamera();
    setResult(null);
    setPreviewDuringScan(null);
    setSearchQuery('');
    setPhase('idle');
  };

  const curatedSamples = useMemo(
    () =>
      CURATED_SAMPLE_SLUGS.map((slug) => REAL_MEDICINE_IMAGES.find((img) => img.slug === slug)).filter(
        (x): x is RealMedicineImageEntry => Boolean(x),
      ),
    [],
  );

  const filteredCatalog = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase();
    if (!q) return REAL_MEDICINE_IMAGES;
    return REAL_MEDICINE_IMAGES.filter(
      (item) =>
        item.tradeName.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.toLowerCase().includes(q)),
    );
  }, [catalogQuery]);

  const searchHits = useMemo(() => searchMedicinesForWarga(searchQuery, 6), [searchQuery]);

  const compMeta = result ? COMPARTMENTS[result.compartment] : null;
  const CompIcon = result ? COMP_ICON[result.compartment] : Pill;

  return (
    <Screen nav="warga" header={<WargaHeader subtitle="Deteksi Kemasan Obat" />}>
      <div className="space-y-4 px-4 pb-6 pt-4">
        {/* Bar Judul & Tombol AI Vision Ringkas */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-[17px] font-bold text-deep">Deteksi Obat</h2>
            <p className="text-[12.5px] text-ink-2">Cek kompartemen A, B, atau C</p>
          </div>
          <button
            type="button"
            onClick={openVisionModal}
            className={cx(
              'inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold transition',
              visionKey
                ? 'border-ok/40 bg-compC-bg text-ok'
                : 'border-line bg-card text-deep hover:bg-tint',
            )}
          >
            <KeyRound size={13} aria-hidden="true" />
            {visionKey ? 'AI Vision ✓' : 'AI Vision'}
          </button>
        </div>

        {/* ==================== FASE 1: KAMERA ==================== */}
        {phase === 'idle' && (
          <>
            <section className="card space-y-3 p-3.5">
              {/* Viewfinder Kamera */}
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-input bg-deep">
                {cameraOn ? (
                  <>
                    <video ref={videoRef} playsInline muted autoPlay className="h-full w-full object-cover" />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-5 right-5 h-0.5 animate-scan rounded-full bg-light shadow-[0_0_12px_2px_rgba(95,211,188,0.75)]"
                    />
                    <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={toggleFacing}
                        aria-label="Ganti kamera"
                        className="grid h-9 w-9 place-items-center rounded-full bg-deep/80 text-white"
                      >
                        <SwitchCamera size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={stopCamera}
                        aria-label="Tutup kamera"
                        className="grid h-9 w-9 place-items-center rounded-full bg-deep/80 text-white"
                      >
                        <X size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center px-5 text-center text-white">
                    <Camera size={28} className="text-light" aria-hidden="true" />
                    <p className="mt-2 font-heading text-[14px] font-semibold">Arahkan ke kemasan obat</p>
                  </div>
                )}

                <span aria-hidden="true" className="pointer-events-none absolute left-3 top-3 h-6 w-6 rounded-tl-md border-l-[3px] border-t-[3px] border-light" />
                <span aria-hidden="true" className="pointer-events-none absolute right-3 top-3 h-6 w-6 rounded-tr-md border-r-[3px] border-t-[3px] border-light" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 h-6 w-6 rounded-bl-md border-b-[3px] border-l-[3px] border-light" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 h-6 w-6 rounded-br-md border-b-[3px] border-r-[3px] border-light" />
              </div>

              {cameraError && (
                <div role="alert" className="flex items-start gap-2 rounded-input bg-warn-bg p-3 text-[12px] text-deep">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0 text-warn" aria-hidden="true" />
                  <span>{cameraError}</span>
                </div>
              )}

              {cameraOn ? (
                <Button variant="gradient" block disabled={!cameraReady} icon={<Camera size={18} />} onClick={captureFromCamera}>
                  Foto &amp; Deteksi
                </Button>
              ) : (
                <Button variant="gradient" block icon={<Camera size={18} />} onClick={() => void openCamera()}>
                  Buka Kamera
                </Button>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-btn border border-mid bg-card px-3 text-[12.5px] font-semibold text-mid transition hover:bg-tint">
                  <Upload size={15} aria-hidden="true" />
                  Galeri / HP
                  <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={handleFilePicked} />
                </label>
                <button
                  type="button"
                  onClick={() => handleSelectSecondaryOnly(false)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-btn border border-compC/50 bg-compC-bg px-3 text-[12.5px] font-semibold text-compC transition hover:bg-compC-bg/80"
                >
                  <Box size={15} aria-hidden="true" />
                  Dus Saja (C)
                </button>
              </div>
            </section>

            {/* Menu Lipat 1: Cari Nama Obat Manual */}
            <Disclosure
              title="Cari nama obat manual"
              subtitle="Tanpa kamera · 220+ obat Indonesia"
              icon={<Search size={18} className="text-mid" aria-hidden="true" />}
            >
              <div className="space-y-2.5">
                <div className="relative">
                  <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
                  <input
                    type="search"
                    aria-label="Cari nama obat"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Ketik Amoxsan, Sanmol, Pil KB…"
                    className="input pl-9 text-[13px]"
                  />
                </div>
                {searchHits.length > 0 && (
                  <div className="divide-y divide-line overflow-hidden rounded-input border border-line bg-surface">
                    {searchHits.map((hit) => (
                      <button
                        key={`${hit.entry.id}-${hit.tradeName}`}
                        type="button"
                        onClick={() => handleSelectSearchHit(hit, false)}
                        className="flex min-h-[48px] w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-tint/60"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-deep">{hit.tradeName}</p>
                          <p className="truncate text-[11.5px] text-ink-2">{hit.entry.active}</p>
                        </div>
                        <span
                          className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white"
                          style={{ backgroundColor: COMPARTMENTS[hit.compartment].color }}
                        >
                          Komp. {hit.compartment}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </Disclosure>

            {/* Menu Lipat 2: Uji Foto Contoh (87 Kemasan Asli) */}
            <Disclosure
              title="Uji dengan foto contoh"
              subtitle="Simulasi instan tanpa kamera"
              badge="87 obat"
              icon={<Grid2x2 size={18} className="text-mid" aria-hidden="true" />}
            >
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {curatedSamples.map((item) => {
                    const entry = INDONESIAN_MEDICINES.find((m) => m.id === item.dictId);
                    const comp = entry ? classifyByAtc(entry.atc).compartment : 'B';
                    return (
                      <button
                        key={item.slug}
                        type="button"
                        onClick={() => handlePickSampleImage(item)}
                        className="flex min-h-[54px] items-center gap-2 rounded-input border border-line bg-surface p-2 text-left transition hover:border-mid"
                      >
                        <img src={item.url} alt="" className="h-9 w-9 shrink-0 rounded bg-white object-contain p-0.5" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12px] font-semibold text-deep">{item.tradeName}</span>
                          <span
                            className="mt-0.5 inline-block rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white"
                            style={{ backgroundColor: COMPARTMENTS[comp].color }}
                          >
                            Komp. {comp}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  block
                  icon={<Grid2x2 size={15} />}
                  onClick={() => {
                    setCatalogQuery('');
                    setCatalogOpen(true);
                  }}
                >
                  Lihat semua 87 obat
                </Button>
              </div>
            </Disclosure>
          </>
        )}

        {/* ==================== FASE 2: MEMINDAI ==================== */}
        {phase === 'scanning' && (
          <section className="card space-y-4 p-4 text-center">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-input bg-deep">
              {previewDuringScan && (
                <img src={previewDuringScan} alt="Kemasan dipindai" className="h-full w-full object-contain p-2 opacity-90" />
              )}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-4 right-4 h-0.5 animate-scan rounded-full bg-light shadow-[0_0_14px_3px_rgba(95,211,188,0.85)]"
              />
            </div>
            <p className="text-[13px] font-semibold text-mid" role="status" aria-live="polite">
              {scanStatus}
            </p>
            <Button variant="secondary" size="sm" block onClick={resetScanner}>
              Batalkan
            </Button>
          </section>
        )}

        {/* ==================== FASE 3: HASIL DETEKSI ==================== */}
        {phase === 'result' && result && compMeta && (
          <div className="space-y-3.5 animate-pop">
            {result.visionFallbackNote && (
              <div role="status" className="flex items-center gap-2 rounded-card bg-warn-bg px-3.5 py-2.5 text-[12px] text-deep">
                <AlertTriangle size={15} className="shrink-0 text-warn" aria-hidden="true" />
                <span className="flex-1">{result.visionFallbackNote}</span>
              </div>
            )}

            {/* Kartu Utama Hasil — Jelas dalam 1 detik */}
            <section className="rounded-card p-4 text-white shadow-card" style={{ backgroundColor: compMeta.color }}>
              <div className="flex items-center gap-3.5">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-card bg-white/20 font-heading text-[26px] font-bold">
                  {result.compartment}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-medium text-white/85">Masukkan ke</p>
                  <h2 className="font-heading text-[19px] font-bold leading-snug">Kompartemen {result.compartment}</h2>
                  <p className="text-[12.5px] text-white/90">{compMeta.shortName}</p>
                </div>
                <CompIcon size={24} className="shrink-0 text-white/85" aria-hidden="true" />
              </div>
            </section>

            {/* Ringkasan Obat */}
            <section className="card flex items-center gap-3.5 p-3.5">
              <img
                src={result.previewDataUrl}
                alt={result.drugName}
                className="h-16 w-16 shrink-0 rounded-input border border-line bg-white object-contain p-1"
              />
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-heading text-[15px] font-bold text-deep">{result.drugName}</h3>
                <p className="truncate text-[13px] text-ink-2">{result.activeIngredient}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="rounded bg-tint px-2 py-0.5 font-mono text-[11px] font-bold text-mid">
                    ATC {result.atcCode}
                  </span>
                  <span className="rounded bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-2">
                    Risiko {result.risk}
                  </span>
                </div>
              </div>
            </section>

            {/* Aksi Utama */}
            <Button variant="gradient" block icon={<Gift size={17} />} onClick={handleUseForPointsClaim}>
              Pakai untuk Klaim +20 Poin
            </Button>

            {/* Detail Lengkap & Panduan (buka jika perlu) */}
            <Disclosure title="Detail ATC & Cara Buang" subtitle={METHOD_LABEL[result.method]}>
              <div className="space-y-3 text-[12.5px]">
                <div className="grid grid-cols-2 gap-2 rounded-input bg-surface p-3">
                  <div>
                    <p className="text-ink-2">Golongan</p>
                    <p className="font-semibold text-deep">{result.atcGroup}</p>
                  </div>
                  <div>
                    <p className="text-ink-2">Kemasan</p>
                    <p className="font-semibold text-deep">{result.packagingForm}</p>
                  </div>
                </div>
                <ol className="space-y-2">
                  {result.disposalSteps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-ink">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-tint font-heading text-[11px] font-bold text-mid">
                        {idx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
                <p className="text-[11.5px] text-ink-2">
                  AI hanya membantu membaca kemasan; keputusan kompartemen mengikuti tabel aturan kode ATC.
                </p>
              </div>
            </Disclosure>

            {/* Koreksi Obat (otomatis terbuka hanya jika foto tidak terbaca) */}
            <Disclosure
              defaultOpen={!result.recognized}
              title={result.recognized ? 'Hasil kurang tepat? Ganti obat' : 'Pilih obat secara manual'}
            >
              <div className="space-y-2.5">
                {result.candidates.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {result.candidates.map((cand) => (
                      <button
                        key={cand.entry.id}
                        type="button"
                        onClick={() => handleSelectSearchHit(cand, true)}
                        className="chip chip-off text-[11.5px]"
                      >
                        {cand.tradeName} (Komp. {cand.compartment})
                      </button>
                    ))}
                  </div>
                )}

                <div className="relative">
                  <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
                  <input
                    type="search"
                    aria-label="Cari koreksi nama obat"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Ketik nama obat…"
                    className="input pl-9 text-[13px]"
                  />
                </div>

                {searchHits.length > 0 && (
                  <div className="divide-y divide-line overflow-hidden rounded-input border border-line bg-surface">
                    {searchHits.map((hit) => (
                      <button
                        key={`fix-${hit.entry.id}-${hit.tradeName}`}
                        type="button"
                        onClick={() => handleSelectSearchHit(hit, true)}
                        className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-[12.5px] hover:bg-tint/60"
                      >
                        <span className="truncate font-semibold text-deep">{hit.tradeName}</span>
                        <span
                          className="shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold text-white"
                          style={{ backgroundColor: COMPARTMENTS[hit.compartment].color }}
                        >
                          Komp. {hit.compartment}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {result.compartment !== 'C' && (
                  <button
                    type="button"
                    onClick={() => handleSelectSecondaryOnly(true)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 text-[12px] font-semibold text-compC hover:underline"
                  >
                    <CheckCircle2 size={14} aria-hidden="true" />
                    Hanya dus / brosur kosong → Kompartemen C
                  </button>
                )}
              </div>
            </Disclosure>

            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="secondary" size="sm" icon={<MapPin size={15} />} onClick={() => nav('/warga/peta')}>
                Peta Dropbox
              </Button>
              <Button variant="secondary" size="sm" icon={<RefreshCw size={15} />} onClick={resetScanner}>
                Pindai Lagi
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Katalog 87 Foto */}
      <ModalDialog
        open={catalogOpen}
        title="Katalog 87 Obat Indonesia"
        subtitle="Ketuk kemasan untuk simulasi deteksi."
        onClose={() => setCatalogOpen(false)}
      >
        <div className="space-y-3">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
            <input
              type="search"
              aria-label="Cari katalog obat"
              value={catalogQuery}
              onChange={(e) => setCatalogQuery(e.target.value)}
              placeholder="Cari Cefixime, Panadol, Bodrex…"
              className="input pl-9 text-[13px]"
            />
          </div>

          <div className="grid max-h-[55dvh] grid-cols-2 gap-2 overflow-y-auto pr-0.5 scroll-area">
            {filteredCatalog.map((item) => {
              const entry = INDONESIAN_MEDICINES.find((m) => m.id === item.dictId);
              const comp = entry ? classifyByAtc(entry.atc).compartment : 'B';
              return (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => handlePickSampleImage(item)}
                  className="flex items-center gap-2 rounded-input border border-line bg-surface p-2 text-left hover:border-mid"
                >
                  <img src={item.url} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded bg-white object-contain p-0.5" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-semibold text-deep">{item.tradeName}</span>
                    <span
                      className="mt-0.5 inline-block rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white"
                      style={{ backgroundColor: COMPARTMENTS[comp].color }}
                    >
                      Komp. {comp}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </ModalDialog>

      {/* Modal AI Vision */}
      <ModalDialog
        open={visionModalOpen}
        title="Pengaturan AI Vision"
        subtitle="Opsional untuk kemasan silau atau buram."
        onClose={() => setVisionModalOpen(false)}
      >
        <form onSubmit={handleSaveVisionKey} className="space-y-3.5">
          <p className="text-[12.5px] leading-relaxed text-ink-2">
            Masukkan <b>Gemini API Key</b> gratis agar kamera memakai Gemini 2.5 Flash Vision. Kunci disimpan hanya di
            perangkat Anda; klasifikasi tetap mengikuti tabel ATC.
          </p>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label htmlFor="vision-api-key" className="text-[13px] font-medium text-deep">
                Gemini API Key
              </label>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-mid hover:underline"
              >
                Buat key gratis
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            </div>
            <div className="relative">
              <input
                id="vision-api-key"
                type={showKeyText ? 'text' : 'password'}
                value={visionDraftKey}
                onChange={(e) => setVisionDraftKey(e.target.value)}
                placeholder="AIzaSy…"
                autoComplete="off"
                spellCheck={false}
                className="input pr-11 font-mono text-[13px]"
              />
              <button
                type="button"
                onClick={() => setShowKeyText((v) => !v)}
                aria-label={showKeyText ? 'Sembunyikan' : 'Tampilkan'}
                className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-md text-ink-2 hover:bg-tint"
              >
                {showKeyText ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Button type="submit" variant="gradient" block icon={<Sparkles size={16} />}>
              Simpan &amp; Aktifkan
            </Button>
            {visionKey && (
              <Button type="button" variant="secondary" size="sm" block onClick={handleDisableVision}>
                Matikan (Pakai OCR Lokal)
              </Button>
            )}
          </div>
        </form>
      </ModalDialog>
    </Screen>
  );
}
