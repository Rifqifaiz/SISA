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
  ScanLine,
  Search,
  ShieldAlert,
  Sparkles,
  SwitchCamera,
  Upload,
  X,
} from 'lucide-react';
import { Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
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
  'vision-ai': 'AI Vision (Gemini) + Tabel ATC',
  'visual-match': 'Sidik Visual + Tabel ATC',
  'ocr-lokal': 'AI OCR Kamera + Tabel ATC',
  'foto-contoh': 'Foto Contoh + Tabel ATC',
  'pencarian-manual': 'Kamus Obat + Tabel ATC',
  'kemasan-sekunder': 'Kemasan Sekunder (Non-B3)',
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

  // Kamera langsung (getUserMedia)
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Pengaturan opsional AI Vision (Gemini API Key lokal di browser)
  const [visionKey, setVisionKey] = useState(() => getSavedVisionApiKey());
  const [visionModalOpen, setVisionModalOpen] = useState(false);
  const [visionDraftKey, setVisionDraftKey] = useState(() => getSavedVisionApiKey());
  const [showKeyText, setShowKeyText] = useState(false);

  // Pencarian manual & modal katalog 87 foto obat Indonesia
  const [searchQuery, setSearchQuery] = useState('');
  const [showCorrectSearch, setShowCorrectSearch] = useState(false);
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

  // Pasang stream kamera jika elemen <video> baru saja ter-mount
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
        setCameraError('Peramban tidak mendukung kamera langsung. Gunakan tombol Kamera HP / Galeri di bawah.');
        return;
      }
      setCameraOn(true);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: nextFacing },
            width: { ideal: 1280 },
            height: { ideal: 860 },
          },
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
        setCameraError(
          'Izin kamera belum aktif atau perangkat tidak memiliki kamera. Gunakan tombol Kamera HP / Galeri atau Foto Contoh.',
        );
      }
    },
    [facingMode, stopCamera],
  );

  const toggleFacing = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    if (cameraOn) {
      void openCamera(next);
    }
  };

  const runRealAnalysis = useCallback(
    async (input: Blob | HTMLCanvasElement, tempPreview: string | null, fileName = '') => {
      stopCamera();
      const jobId = ++scanJobRef.current;
      window.clearTimeout(sampleTimerRef.current);
      setPreviewDuringScan(tempPreview);
      setScanStatus('Memproses foto kemasan obat…');
      setShowCorrectSearch(false);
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
          showToast(`Terdeteksi: ${detected.drugName} → Kompartemen ${detected.compartment}`);
        } else {
          showToast('Teks kurang jelas — pilih nama obat dari daftar di bawah', 'warn');
        }
      } catch {
        if (scanJobRef.current !== jobId) return;
        showToast('Gagal memproses foto, silakan coba lagi atau cari nama obat', 'warn');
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
    setScanStatus('Membaca kemasan & mencocokkan kode ATC…');
    setShowCorrectSearch(false);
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
      showToast(`Terdeteksi: ${detected.drugName} → Kompartemen ${detected.compartment}`);
    }, 520);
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
    setShowCorrectSearch(false);
    setPhase('result');
    showToast(`${detected.drugName} → Kompartemen ${detected.compartment}`);
  };

  const handleSelectSecondaryOnly = (keepCurrentPhoto = false) => {
    stopCamera();
    const detected = buildSecondaryPackagingResult(
      keepCurrentPhoto && result?.previewDataUrl ? result.previewDataUrl : undefined,
    );
    setResult(detected);
    setShowCorrectSearch(false);
    setPhase('result');
    showToast('Dus & brosur kosong → Kompartemen C (Hijau)');
  };

  const handleUseForPointsClaim = () => {
    if (!result) return;
    const activePointCode = scannedDropbox?.code ?? '#00412';
    setPendingScanDraft({
      photoUrl: result.previewDataUrl,
      photoLabel: `${result.drugName} (hasil deteksi kamera) di depan dropbox ${activePointCode}`,
      drugName: result.recognized ? result.drugName : 'Kemasan obat terpindai',
      activeIngredient: result.recognized ? result.activeIngredient : 'Perlu verifikasi farmasi',
      atcCode: result.recognized ? result.atcCode : 'PERLU CEK',
      risk: result.risk,
      compartment: result.compartment,
    });
    showToast('Hasil deteksi disiapkan di form Mode Berpoin (+20 poin)');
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
    showToast(cleaned ? 'AI Vision (Gemini) diaktifkan untuk kamera' : 'Beralih ke mode OCR Lokal');
  };

  const handleDisableVision = () => {
    setSavedVisionApiKey('');
    setVisionKey('');
    setVisionDraftKey('');
    setVisionModalOpen(false);
    showToast('AI Vision dimatikan · Kembali ke OCR Lokal gratis');
  };

  const resetScanner = () => {
    scanJobRef.current += 1;
    window.clearTimeout(sampleTimerRef.current);
    stopCamera();
    setResult(null);
    setPreviewDuringScan(null);
    setSearchQuery('');
    setShowCorrectSearch(false);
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
    <Screen nav="warga" header={<WargaHeader subtitle="Deteksi kemasan obat · Kamera AI + Tabel ATC" />}>
      <div className="space-y-3.5 px-4 pb-6 pt-3.5">
        {/* Ringkasan fungsi & status mesin pembaca di atas */}
        <section className="rounded-card bg-sisa-grad p-3.5 text-white shadow-card">
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.7px] text-light">
                Panduan Pemilahan Kamera
              </p>
              <h2 className="mt-0.5 font-heading text-[16px] font-bold leading-snug">
                Cek Kompartemen A / B / C
              </h2>
              <p className="mt-0.5 text-[12px] text-white/85">
                Arahkan kamera ke kemasan obat sisa agar langsung tahu lubang dropbox yang benar.
              </p>
            </div>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-input bg-white/15 text-light">
              <ScanLine size={21} aria-hidden="true" />
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/15 pt-2.5">
            <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-white/95">
              <span
                aria-hidden="true"
                className={cx('h-2 w-2 shrink-0 rounded-full', visionKey ? 'bg-light' : 'bg-white/60')}
              />
              <span className="truncate">
                {visionKey ? 'AI Vision Aktif (Gemini)' : 'Mesin: OCR Lokal (Gratis)'}
              </span>
            </span>
            <button
              type="button"
              onClick={openVisionModal}
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 text-[11px] font-semibold text-white transition hover:bg-white/25"
            >
              <KeyRound size={12} aria-hidden="true" />
              {visionKey ? 'Ubah AI Vision' : 'Aktifkan AI Vision'}
            </button>
          </div>
        </section>

        {/* ==================== FASE 1: KAMERA & PILIH FOTO ==================== */}
        {phase === 'idle' && (
          <>
            <section className="card space-y-3 p-3.5">
              {/* Viewfinder Kamera */}
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-input bg-deep">
                {cameraOn ? (
                  <>
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      autoPlay
                      className="h-full w-full object-cover"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-5 right-5 h-0.5 animate-scan rounded-full bg-light shadow-[0_0_12px_2px_rgba(95,211,188,0.75)]"
                    />
                    <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={toggleFacing}
                        aria-label="Ganti kamera depan atau belakang"
                        className="grid h-9 w-9 place-items-center rounded-full bg-deep/80 text-white backdrop-blur-sm transition hover:bg-deep"
                      >
                        <SwitchCamera size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={stopCamera}
                        aria-label="Tutup kamera"
                        className="grid h-9 w-9 place-items-center rounded-full bg-deep/80 text-white backdrop-blur-sm transition hover:bg-deep"
                      >
                        <X size={16} aria-hidden="true" />
                      </button>
                    </div>
                    <span className="pointer-events-none absolute bottom-2.5 left-1/2 max-w-[90%] -translate-x-1/2 truncate rounded-full bg-deep/80 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                      {cameraReady ? 'Posisikan nama obat jelas di dalam bingkai' : 'Membuka kamera…'}
                    </span>
                  </>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center px-5 text-center text-white">
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-white/12 text-light">
                      <Camera size={24} aria-hidden="true" />
                    </span>
                    <p className="mt-2 font-heading text-[14px] font-semibold">
                      Pindai kemasan obat sisa
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-white/80">
                      Foto strip, dus, botol sirup, atau tube salep untuk melihat rekomendasi A / B / C.
                    </p>
                  </div>
                )}

                {/* Bingkai sudut viewfinder */}
                <span aria-hidden="true" className="pointer-events-none absolute left-3 top-3 h-6 w-6 rounded-tl-md border-l-[3px] border-t-[3px] border-light" />
                <span aria-hidden="true" className="pointer-events-none absolute right-3 top-3 h-6 w-6 rounded-tr-md border-r-[3px] border-t-[3px] border-light" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 h-6 w-6 rounded-bl-md border-b-[3px] border-l-[3px] border-light" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 h-6 w-6 rounded-br-md border-b-[3px] border-r-[3px] border-light" />
              </div>

              {cameraError && (
                <div role="alert" className="flex items-start gap-2 rounded-input border border-warn/40 bg-warn-bg p-2.5 text-[11.5px] text-deep">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0 text-warn" aria-hidden="true" />
                  <span>{cameraError}</span>
                </div>
              )}

              {/* Tombol Utama Kamera */}
              {cameraOn ? (
                <Button
                  variant="gradient"
                  block
                  disabled={!cameraReady}
                  icon={<Camera size={18} />}
                  onClick={captureFromCamera}
                >
                  Ambil Foto &amp; Deteksi Obat
                </Button>
              ) : (
                <Button
                  variant="gradient"
                  block
                  icon={<Camera size={18} />}
                  onClick={() => void openCamera()}
                >
                  Buka Kamera Langsung
                </Button>
              )}

              {/* Alternatif Unggah Foto & Dus Kosong */}
              <div className="grid grid-cols-2 gap-2">
                <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-btn border border-mid bg-card px-2.5 text-[12px] font-semibold text-mid transition hover:bg-tint">
                  <Upload size={15} aria-hidden="true" />
                  Kamera HP / Galeri
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="sr-only"
                    onChange={handleFilePicked}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => handleSelectSecondaryOnly(false)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-btn border border-compC/50 bg-compC-bg px-2.5 text-[12px] font-semibold text-compC transition hover:bg-compC-bg/80"
                >
                  <Box size={15} aria-hidden="true" />
                  Dus / Brosur Saja
                </button>
              </div>
            </section>

            {/* Pencarian Cepat Nama Obat (220+ Obat Indonesia) */}
            <section className="card space-y-2.5 p-3.5">
              <label htmlFor="deteksi-search" className="block font-heading text-[14px] font-semibold text-deep">
                Cari cepat nama obat (tanpa foto)
              </label>
              <div className="relative">
                <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
                <input
                  id="deteksi-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Ketik merek atau zat aktif (mis. Amoxsan, Sanmol, Pil KB)…"
                  className="input pl-9 text-[13px]"
                />
              </div>

              {searchHits.length > 0 && (
                <div className="divide-y divide-line overflow-hidden rounded-input border border-line bg-surface">
                  {searchHits.map((hit) => {
                    const meta = COMPARTMENTS[hit.compartment];
                    return (
                      <button
                        key={`${hit.entry.id}-${hit.tradeName}`}
                        type="button"
                        onClick={() => handleSelectSearchHit(hit, false)}
                        className="flex min-h-[48px] w-full items-center justify-between gap-2.5 px-3 py-2 text-left transition hover:bg-tint/60"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-semibold text-deep">{hit.tradeName}</p>
                          <p className="truncate text-[11px] text-ink-2">
                            {hit.entry.active} · <span className="font-mono">{hit.atcCode}</span>
                          </p>
                        </div>
                        <span
                          className="shrink-0 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold text-white"
                          style={{ backgroundColor: meta.color }}
                        >
                          Komp. {hit.compartment}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Uji Foto Contoh Kemasan Asli Indonesia */}
            <section className="card space-y-2.5 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-heading text-[14px] font-semibold text-deep">Uji foto kemasan contoh</h3>
                  <p className="text-[11px] text-ink-2">Ketuk untuk simulasi deteksi instan tanpa kamera.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCatalogQuery('');
                    setCatalogOpen(true);
                  }}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-btn border border-line bg-surface px-2.5 text-[11px] font-semibold text-mid hover:bg-tint"
                >
                  <Grid2x2 size={13} aria-hidden="true" />
                  87 Obat
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {curatedSamples.map((item) => {
                  const entry = INDONESIAN_MEDICINES.find((m) => m.id === item.dictId);
                  const comp = entry ? classifyByAtc(entry.atc).compartment : 'B';
                  const meta = COMPARTMENTS[comp];
                  return (
                    <button
                      key={item.slug}
                      type="button"
                      onClick={() => handlePickSampleImage(item)}
                      className="flex min-h-[56px] items-center gap-2 rounded-input border border-line bg-surface p-2 text-left transition hover:border-mid/60 hover:bg-tint/40 active:scale-[0.98]"
                    >
                      <img
                        src={item.url}
                        alt=""
                        className="h-10 w-10 shrink-0 rounded-md bg-white object-contain p-0.5"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11.5px] font-semibold text-deep">{item.tradeName}</span>
                        <span
                          className="mt-0.5 inline-block rounded-full px-1.5 py-0.5 text-[9.5px] font-bold text-white"
                          style={{ backgroundColor: meta.color }}
                        >
                          Kompartemen {comp}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <p className="rounded-card border border-line bg-card px-3.5 py-2.5 text-[11.5px] leading-relaxed text-ink-2">
              <Sparkles size={13} className="mr-1 inline text-mid" aria-hidden="true" />
              <b>Transparansi AI:</b> AI OCR hanya membantu membaca teks &amp; kemasan; penentuan kompartemen selalu
              mengikuti <b>tabel aturan kode ATC</b> yang dapat diaudit.
            </p>
          </>
        )}

        {/* ==================== FASE 2: MEMINDAI ==================== */}
        {phase === 'scanning' && (
          <section className="card space-y-3.5 p-4 text-center">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-input bg-deep">
              {previewDuringScan && (
                <img
                  src={previewDuringScan}
                  alt="Foto kemasan obat yang sedang dipindai"
                  className="h-full w-full object-contain bg-deep/90 p-2 opacity-90"
                />
              )}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-4 right-4 h-0.5 animate-scan rounded-full bg-light shadow-[0_0_14px_3px_rgba(95,211,188,0.85)]"
              />
            </div>

            <div className="space-y-1">
              <p className="font-heading text-[15px] font-semibold text-deep">Menganalisis kemasan obat…</p>
              <p className="text-[12px] text-mid" role="status" aria-live="polite">
                {scanStatus}
              </p>
            </div>

            <Button variant="secondary" size="sm" block onClick={resetScanner}>
              Batalkan
            </Button>
          </section>
        )}

        {/* ==================== FASE 3: HASIL DETEKSI ==================== */}
        {phase === 'result' && result && compMeta && (
          <div className="space-y-3 animate-pop">
            {result.visionFallbackNote && (
              <div role="status" className="flex items-start gap-2 rounded-card border border-warn/45 bg-warn-bg p-3 text-[11.5px] text-deep">
                <AlertTriangle size={16} className="mt-0.5 shrink-0 text-warn" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{result.visionFallbackNote}</p>
                  <button type="button" onClick={openVisionModal} className="mt-0.5 font-semibold text-mid underline">
                    Periksa pengaturan AI Vision
                  </button>
                </div>
              </div>
            )}

            {/* Banner Arah Kompartemen (Merah A / Teal B / Hijau C) */}
            <section
              className="rounded-card p-4 text-white shadow-card"
              style={{ backgroundColor: compMeta.color }}
            >
              <div className="flex items-start gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-input bg-white/20 font-heading text-[22px] font-bold">
                  {result.compartment}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.7px] text-white/85">
                    Rekomendasi Dropbox SISA
                  </p>
                  <h2 className="mt-0.5 font-heading text-[17px] font-bold leading-snug">
                    Masukkan ke Kompartemen {result.compartment}
                  </h2>
                  <p className="mt-0.5 text-[12px] text-white/90">
                    {compMeta.shortName} · {compMeta.routeLabel}
                  </p>
                </div>
                <CompIcon size={22} className="shrink-0 text-white/85" aria-hidden="true" />
              </div>
            </section>

            {/* Detail Kemasan + Kode ATC */}
            <section className="card space-y-3 p-3.5">
              <div className="flex items-start gap-3">
                <img
                  src={result.previewDataUrl}
                  alt={`Foto ${result.drugName}`}
                  className="h-20 w-20 shrink-0 rounded-input border border-line bg-white object-contain p-1"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-tint px-2 py-0.5 text-[10px] font-semibold text-mid">
                      {METHOD_LABEL[result.method]}
                    </span>
                    <span
                      className={cx(
                        'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                        result.recognized ? 'bg-compC-bg text-ok' : 'bg-warn-bg text-warn',
                      )}
                    >
                      {result.recognized ? 'Teridentifikasi' : 'Perlu cek manual'}
                    </span>
                  </div>
                  <h3 className="mt-1 font-heading text-[15px] font-bold leading-snug text-deep">
                    {result.drugName}
                  </h3>
                  <p className="text-[12px] text-ink-2">
                    Zat aktif: <b className="font-medium text-ink">{result.activeIngredient}</b>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-input bg-surface p-2.5 text-[11.5px]">
                <div>
                  <p className="text-ink-2">Kode ATC</p>
                  <p className="font-mono font-bold text-deep">{result.atcCode}</p>
                </div>
                <div>
                  <p className="text-ink-2">Tingkat Risiko</p>
                  <p
                    className="font-semibold"
                    style={{
                      color:
                        result.risk === 'Tinggi'
                          ? '#C2544B'
                          : result.risk === 'Non-B3'
                            ? '#3D9A5B'
                            : '#16697A',
                    }}
                  >
                    {result.risk}
                  </p>
                </div>
                <div>
                  <p className="text-ink-2">Golongan</p>
                  <p className="font-medium text-ink">{result.atcGroup}</p>
                </div>
                <div>
                  <p className="text-ink-2">Bentuk / Kemasan</p>
                  <p className="font-medium text-ink">{result.packagingForm}</p>
                </div>
              </div>

              <p className="rounded-input border border-mid/25 bg-tint/45 px-3 py-2 text-[11px] text-ink-2">
                AI hanya membantu membaca kemasan; keputusan kompartemen selalu mengikuti tabel aturan kode ATC.
              </p>
            </section>

            {/* Panduan Langkah Pembuangan */}
            <section className="card space-y-2 p-3.5">
              <h3 className="font-heading text-[14px] font-semibold text-deep">Cara buang di dropbox SISA</h3>
              <ol className="space-y-2">
                {result.disposalSteps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-[12px] leading-relaxed text-ink">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-tint font-heading text-[11px] font-bold text-mid">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </section>

            {/* Koreksi Cepat jika OCR kurang tepat */}
            <section className="card space-y-2.5 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12px] font-semibold text-deep">
                  {result.recognized ? 'Hasil kurang sesuai dengan kemasan?' : 'Pilih obat yang sesuai kemasan:'}
                </p>
                <button
                  type="button"
                  onClick={() => setShowCorrectSearch((v) => !v)}
                  className="text-[11.5px] font-semibold text-mid underline"
                >
                  {showCorrectSearch ? 'Tutup pencarian' : 'Cari manual'}
                </button>
              </div>

              {result.candidates.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {result.candidates.map((cand) => (
                    <button
                      key={cand.entry.id}
                      type="button"
                      onClick={() => handleSelectSearchHit(cand, true)}
                      className="chip chip-off text-[11px]"
                    >
                      {cand.tradeName} (Komp. {cand.compartment})
                    </button>
                  ))}
                </div>
              )}

              {(showCorrectSearch || !result.recognized) && (
                <div className="space-y-2 pt-1">
                  <div className="relative">
                    <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
                    <input
                      type="search"
                      aria-label="Cari koreksi nama obat"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Ketik nama obat pada kemasan…"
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
                          className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-[12px] hover:bg-tint/60"
                        >
                          <span className="truncate font-semibold text-deep">
                            {hit.tradeName} <span className="font-normal text-ink-2">({hit.entry.active})</span>
                          </span>
                          <span
                            className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                            style={{ backgroundColor: COMPARTMENTS[hit.compartment].color }}
                          >
                            Komp. {hit.compartment}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {result.compartment !== 'C' && (
                <button
                  type="button"
                  onClick={() => handleSelectSecondaryOnly(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 text-[11.5px] font-semibold text-compC hover:underline"
                >
                  <CheckCircle2 size={14} aria-hidden="true" />
                  Ini hanya dus/brosur kosong (tanpa obat) → Kompartemen C
                </button>
              )}
            </section>

            {/* Tombol Aksi Terhubung ke Mode Berpoin & Peta */}
            <div className="space-y-2">
              <Button
                variant="gradient"
                block
                icon={<Gift size={17} />}
                onClick={handleUseForPointsClaim}
              >
                Gunakan untuk Klaim +20 Poin
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" size="sm" icon={<MapPin size={15} />} onClick={() => nav('/warga/peta')}>
                  Peta Dropbox
                </Button>
                <Button variant="secondary" size="sm" icon={<RefreshCw size={15} />} onClick={resetScanner}>
                  Pindai Obat Lain
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal Katalog 87 Foto Kemasan Obat Asli Indonesia */}
      <ModalDialog
        open={catalogOpen}
        title="Katalog 87 Kemasan Obat Indonesia"
        subtitle="Pilih kemasan asli untuk menguji klasifikasi kompartemen A / B."
        onClose={() => setCatalogOpen(false)}
      >
        <div className="space-y-3">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
            <input
              type="search"
              aria-label="Filter katalog foto obat"
              value={catalogQuery}
              onChange={(e) => setCatalogQuery(e.target.value)}
              placeholder="Cari nama obat (mis. Cefixime, Panadol, Bodrex)…"
              className="input pl-9 text-[13px]"
            />
          </div>

          <div className="grid max-h-[55dvh] grid-cols-2 gap-2 overflow-y-auto pr-0.5 scroll-area">
            {filteredCatalog.map((item) => {
              const entry = INDONESIAN_MEDICINES.find((m) => m.id === item.dictId);
              const comp = entry ? classifyByAtc(entry.atc).compartment : 'B';
              const meta = COMPARTMENTS[comp];
              return (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => handlePickSampleImage(item)}
                  className="flex items-center gap-2 rounded-input border border-line bg-surface p-2 text-left transition hover:border-mid hover:bg-tint/40"
                >
                  <img
                    src={item.url}
                    alt=""
                    loading="lazy"
                    className="h-10 w-10 shrink-0 rounded-md bg-white object-contain p-0.5"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11.5px] font-semibold text-deep">{item.tradeName}</span>
                    <span
                      className="mt-0.5 inline-block rounded-full px-1.5 py-0.5 text-[9.5px] font-bold text-white"
                      style={{ backgroundColor: meta.color }}
                    >
                      Komp. {comp}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          {filteredCatalog.length === 0 && (
            <p className="py-4 text-center text-small text-ink-2">Tidak ada kemasan yang cocok dengan kata kunci tersebut.</p>
          )}
        </div>
      </ModalDialog>

      {/* Modal Pengaturan AI Vision (Gemini API Key Opsional) */}
      <ModalDialog
        open={visionModalOpen}
        title="Pengaturan AI Vision (Opsional)"
        subtitle="Tingkatkan akurasi baca kemasan silau, buram, miring, atau di luar kamus lokal."
        onClose={() => setVisionModalOpen(false)}
      >
        <form onSubmit={handleSaveVisionKey} className="space-y-3.5">
          <div className="rounded-input border border-mid/25 bg-tint/50 p-3 text-[12px] leading-relaxed text-ink">
            <p>
              Dengan memasukkan <b>Gemini API Key</b> gratis, kamera akan membaca foto menggunakan{' '}
              <b>Gemini 2.5 Flash Vision</b>. Penentuan kompartemen <b>A / B / C</b> tetap dikunci mengikuti{' '}
              <b>tabel aturan kode ATC</b>.
            </p>
            <p className="mt-1.5 text-[11px] text-ink-2">
              Kunci hanya disimpan di browser perangkat Anda (<span className="font-mono">localStorage</span>) dan tidak
              pernah dikirim ke server lain. Bila kosong atau kuota habis, sistem otomatis memakai OCR lokal gratis.
            </p>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label htmlFor="vision-api-key" className="text-[12px] font-semibold text-deep">
                Gemini API Key
              </label>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-mid hover:underline"
              >
                Buat key gratis
                <ExternalLink size={11} aria-hidden="true" />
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
                aria-label={showKeyText ? 'Sembunyikan API Key' : 'Tampilkan API Key'}
                className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-md text-ink-2 hover:bg-tint"
              >
                {showKeyText ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Button type="submit" variant="gradient" block icon={<Sparkles size={16} />}>
              Simpan &amp; Aktifkan AI Vision
            </Button>
            {visionKey && (
              <Button type="button" variant="secondary" size="sm" block onClick={handleDisableVision}>
                Nonaktifkan AI Vision (Pakai OCR Lokal)
              </Button>
            )}
          </div>
        </form>
      </ModalDialog>
    </Screen>
  );
}
