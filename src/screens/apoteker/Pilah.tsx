import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  FileText,
  Gift,
  ImageUp,
  KeyRound,
  Layers,
  Lock,
  Package,
  QrCode,
  Recycle,
  RefreshCw,
  ScanBarcode,
  Search,
  Sparkles,
  Trash2,
  TriangleAlert,
  Wifi,
  X,
} from 'lucide-react';
import { AppHeader, PillarChip, Screen } from '../../components/Screen';
import { Stepper } from '../../components/Stepper';
import { Button } from '../../components/Button';
import { NumberField } from '../../components/NumberField';
import { RiskBadge } from '../../components/RiskBadge';
import { Sheet } from '../../components/Sheet';
import { ConfidenceField, ConfidenceTag, type Confidence } from '../../components/ConfidenceField';
import { PackIllustration } from '../../components/PackIllustration';
import { REAL_MEDICINE_IMAGES, type RealMedicineImageEntry } from '../../data/medicineImages';
import {
  AI_FIELD_LABELS,
  PRODUCTS,
  SAMPLE_PHOTOS,
  productById,
  type AiFieldKey,
  type Product,
  type SamplePhoto,
} from '../../data/products';
import { CONTAINERS, RULES_NOTE, classifyAtc } from '../../data/rules';
import { KECAMATAN, OWN_PHARMACY } from '../../data/pharmacies';
import { SECONDARY_KG, estimatePrimaryKg, expiryIsPast } from '../../data/seed';
import { cx, fmtDateShort } from '../../lib/format';
import {
  PACKAGING_CATALOG,
  PACKAGING_KINDS,
  analyzePackagingPhoto,
  buildResultFromBarcodePayload,
  detectBarcodeFromCanvas,
  getSavedVisionApiKey,
  packagingForSample,
  resolveProductFromFields,
  searchIndonesianMedicines,
  setSavedVisionApiKey,
  type MedicineCandidate,
  type PackagingKind,
  type PackagingPrediction,
  type ScanResult,
} from '../../lib/packagingScanner';
import { useSisa } from '../../store/SisaContext';
import { REASONS, type CegahEntry, type PilahEntry, type Reason } from '../../types';

type Phase = 'camera' | 'reading' | 'form' | 'questions' | 'result';
type Source = 'contoh' | 'barcode' | 'kamera' | 'galeri' | 'iot';
type LiveCameraMode = 'photo' | 'barcode' | null;

const STEPS = ['Foto kemasan', 'Periksa hasil AI', 'Tanya warga', 'Klasifikasi'];
const PHASE_STEP: Record<Phase, number> = { camera: 0, reading: 0, form: 1, questions: 2, result: 3 };
const FIELD_ORDER: AiFieldKey[] = ['name', 'active', 'strength', 'form', 'batch', 'expiry'];
const SOURCE_LABEL: Record<Source, string> = {
  contoh: 'Foto asli pasaran',
  barcode: 'Dari barcode / QR 2D',
  kamera: 'Dari kamera langsung',
  galeri: 'Dari foto unggahan',
  iot: 'Sensor IoT / Foto Pasaran',
};

interface Reading {
  product: Product;
  glossy: boolean;
  source: Source;
  values: Record<AiFieldKey, string>;
  confidence: Record<AiFieldKey, Confidence>;
  hints: Partial<Record<AiFieldKey, string>>;
  packaging: PackagingPrediction;
  candidates?: MedicineCandidate[];
  engineUsed?: 'vision-ai' | 'local-ocr' | 'barcode';
  ocrRawText?: string;
}

function readingFromSample(s: SamplePhoto, source: Source): Reading {
  const baseProduct = productById(s.productId)!;
  const displayName = s.displayName || baseProduct.name;
  const isPromag = s.id === 's-promag';
  const product: Product = isPromag
    ? { ...baseProduct, name: 'Promag Tablet', strength: '1 strip', form: 'Tablet', unit: 'tablet' }
    : { ...baseProduct, name: displayName };
  const values: Record<AiFieldKey, string> = {
    name: product.name,
    active: product.active,
    strength: product.strength,
    form: product.form,
    batch: s.batch,
    expiry: s.expiry,
  };
  const confidence = Object.fromEntries(
    FIELD_ORDER.map((k) => [k, s.uncertain[k] ? 'periksa' : 'yakin']),
  ) as Record<AiFieldKey, Confidence>;
  return {
    product,
    glossy: Boolean(s.glossy),
    source,
    values,
    confidence,
    hints: s.uncertain,
    packaging: packagingForSample(s, product),
  };
}

function readingFromSimulatedBarcode(): Reading {
  const product = PRODUCTS[Math.floor(Math.random() * PRODUCTS.length)];
  const now = new Date();
  const exp = new Date(now.getFullYear(), now.getMonth() + Math.floor(Math.random() * 30) - 6, 1);
  const pad = (n: number) => String(n).padStart(2, '0');
  const values: Record<AiFieldKey, string> = {
    name: product.name,
    active: product.active,
    strength: product.strength,
    form: product.form,
    batch: `${product.name.slice(0, 3).toUpperCase()}${pad(exp.getFullYear() % 100)}${pad(exp.getMonth() + 1)}X`,
    expiry: `${pad(exp.getMonth() + 1)}/${exp.getFullYear()}`,
  };
  const confidence = Object.fromEntries(FIELD_ORDER.map((k) => [k, 'yakin'])) as Record<AiFieldKey, Confidence>;
  return {
    product,
    glossy: false,
    source: 'barcode',
    values,
    confidence,
    hints: {},
    packaging: {
      kind: product.form === 'Suspensi' ? 'Botol Sirup / Cairan' : 'Dus Karton (Kemasan Sekunder)',
      confidence: 'yakin',
      cues: ['Data kode matriks 2D kemasan (simulasi)'],
    },
  };
}

function readingFromScanResult(res: ScanResult, source: Source): Reading {
  return {
    product: res.product,
    glossy: res.glossy,
    source,
    values: res.values,
    confidence: res.confidence,
    hints: res.hints,
    packaging: res.packaging,
    candidates: res.candidates,
    engineUsed: res.engineUsed,
    ocrRawText: res.ocrRawText,
  };
}

function Viewfinder({ children, scanning = true, caption }: { children?: ReactNode; scanning?: boolean; caption?: string }) {
  const corner = 'pointer-events-none absolute h-8 w-8 border-light';
  return (
    <div className="relative aspect-[16/11] w-full overflow-hidden rounded-card bg-deep">
      {children}
      <span className={cx(corner, 'left-4 top-4 rounded-tl-lg border-l-[3px] border-t-[3px]')} />
      <span className={cx(corner, 'right-4 top-4 rounded-tr-lg border-r-[3px] border-t-[3px]')} />
      <span className={cx(corner, 'bottom-4 left-4 rounded-bl-lg border-b-[3px] border-l-[3px]')} />
      <span className={cx(corner, 'bottom-4 right-4 rounded-br-lg border-b-[3px] border-r-[3px]')} />
      {scanning && (
        <span
          aria-hidden
          className="pointer-events-none absolute left-6 right-6 h-0.5 animate-scan rounded-full bg-light shadow-[0_0_12px_2px_rgba(95,211,188,0.7)]"
        />
      )}
      {caption && (
        <span className="pointer-events-none absolute bottom-3 left-1/2 max-w-[88%] -translate-x-1/2 truncate rounded-full border border-white/[0.18] bg-deep/85 px-3 py-1 text-label text-white">
          {caption}
        </span>
      )}
    </div>
  );
}

export default function Pilah() {
  const nav = useNavigate();
  const { entries, addEntry, showToast } = useSisa();
  const [phase, setPhase] = useState<Phase>('camera');
  const [reading, setReading] = useState<Reading | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [scanStatus, setScanStatus] = useState('AI membaca kemasan…');
  const [touched, setTouched] = useState<Partial<Record<AiFieldKey, boolean>>>({});
  const [packagingTouched, setPackagingTouched] = useState(false);
  const [qtyReceived, setQtyReceived] = useState('');
  const [qtyLeft, setQtyLeft] = useState('');
  const [reason, setReason] = useState<Reason | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [kecamatan, setKecamatan] = useState(OWN_PHARMACY.kecamatan);
  const [qrSheet, setQrSheet] = useState(false);
  const [sheetScanning, setSheetScanning] = useState(false);
  const [sheetScanError, setSheetScanError] = useState<string | null>(null);
  const sheetVideoRef = useRef<HTMLVideoElement | null>(null);
  const sheetStreamRef = useRef<MediaStream | null>(null);
  const sheetTimerRef = useRef<number | undefined>(undefined);

  // Live camera state
  const [cameraMode, setCameraMode] = useState<LiveCameraMode>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);

  // AI Vision settings & quick medicine search
  const [visionKey, setVisionKey] = useState(() => getSavedVisionApiKey());
  const [visionSheet, setVisionSheet] = useState(false);
  const [visionDraftKey, setVisionDraftKey] = useState(() => getSavedVisionApiKey());
  const [quickQuery, setQuickQuery] = useState('');

  // IoT Drop-Box Camera & 87 Real Indonesian Market Medicine Catalog
  const [iotSheet, setIotSheet] = useState(false);
  const [iotCamUrl, setIotCamUrl] = useState(() => {
    try {
      return localStorage.getItem('sisa-iot-cam-url') ?? '';
    } catch {
      return '';
    }
  });
  const [iotBusy, setIotBusy] = useState(false);
  const [iotError, setIotError] = useState<string | null>(null);
  const [iotCatalogQuery, setIotCatalogQuery] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const barcodeLoopRef = useRef<number | undefined>(undefined);
  const timer = useRef<number | undefined>(undefined);
  const photoRef = useRef<string | null>(null);
  const scanJobIdRef = useRef(0);

  const stopCamera = useCallback(() => {
    window.clearInterval(barcodeLoopRef.current);
    barcodeLoopRef.current = undefined;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
    setCameraMode(null);
  }, []);

  const clearTemporaryPhoto = useCallback(() => {
    if (photoRef.current) {
      URL.revokeObjectURL(photoRef.current);
      photoRef.current = null;
    }
    setPhotoUrl(null);
  }, []);

  const stopSheetScanner = useCallback(() => {
    window.clearInterval(sheetTimerRef.current);
    sheetTimerRef.current = undefined;
    if (sheetStreamRef.current) {
      sheetStreamRef.current.getTracks().forEach((t) => t.stop());
      sheetStreamRef.current = null;
    }
    if (sheetVideoRef.current) {
      sheetVideoRef.current.srcObject = null;
    }
    setSheetScanning(false);
  }, []);

  const applyScannedQrPayload = useCallback(
    (payload: string): boolean => {
      const m = payload.match(/(SISA-[A-Z0-9]{3,10})/i);
      if (!m) return false;
      const code = m[1].toUpperCase();
      const fromStore = entries.find((x): x is CegahEntry => x.pillar === 'CEGAH' && x.code.toUpperCase() === code);
      if (fromStore) {
        setQtyReceived(String(fromStore.qtyGiven));
        setQrCode(fromStore.code);
      } else {
        const parsed = buildResultFromBarcodePayload(payload);
        if (parsed.detectedQtyGiven) setQtyReceived(String(parsed.detectedQtyGiven));
        setQrCode(code);
      }
      stopSheetScanner();
      setQrSheet(false);
      showToast(`QR ${code} berhasil dipindai`);
      return true;
    },
    [entries, showToast, stopSheetScanner],
  );

  const startSheetScanner = async () => {
    stopSheetScanner();
    setSheetScanError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setSheetScanError('Kamera tidak tersedia di browser ini. Unggah gambar QR atau pilih dari daftar di bawah.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 960 }, height: { ideal: 640 } },
        audio: false,
      });
      sheetStreamRef.current = stream;
      setSheetScanning(true);
      window.setTimeout(() => {
        if (sheetVideoRef.current) {
          sheetVideoRef.current.srcObject = stream;
          void sheetVideoRef.current.play().catch(() => {});
        }
      }, 40);

      const scanCanvas = document.createElement('canvas');
      let busy = false;
      sheetTimerRef.current = window.setInterval(async () => {
        if (busy) return;
        const v = sheetVideoRef.current;
        if (!v || v.readyState < 2 || v.videoWidth === 0) return;
        busy = true;
        try {
          const scale = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight));
          scanCanvas.width = Math.round(v.videoWidth * scale);
          scanCanvas.height = Math.round(v.videoHeight * scale);
          scanCanvas.getContext('2d')?.drawImage(v, 0, 0, scanCanvas.width, scanCanvas.height);
          const raw = await detectBarcodeFromCanvas(scanCanvas);
          if (raw && !applyScannedQrPayload(raw)) {
            setSheetScanError('Kode terbaca tetapi bukan format QR SISA (SISA-XXXX).');
          }
        } finally {
          busy = false;
        }
      }, 300);
    } catch {
      setSheetScanError('Izin kamera belum aktif. Unggah gambar struk QR atau pilih entri di bawah.');
    }
  };

  const onQrImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSheetScanError(null);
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
      if (!raw || !applyScannedQrPayload(raw)) {
        setSheetScanError('QR SISA tidak ditemukan pada gambar tersebut.');
      }
    } catch {
      setSheetScanError('Gagal membaca gambar QR.');
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  useEffect(
    () => () => {
      scanJobIdRef.current++;
      window.clearTimeout(timer.current);
      stopCamera();
      stopSheetScanner();
      if (photoRef.current) URL.revokeObjectURL(photoRef.current);
    },
    [stopCamera, stopSheetScanner],
  );

  const finishScanToForm = useCallback(
    (nextReading: Reading, detectedQr?: string, detectedQty?: number) => {
      clearTemporaryPhoto();
      setReading(nextReading);
      setTouched({});
      setPackagingTouched(false);
      setQuickQuery('');
      if (detectedQr) setQrCode(detectedQr);
      if (detectedQty) setQtyReceived(String(detectedQty));
      setPhase('form');
    },
    [clearTemporaryPhoto],
  );

  const startSimulated = (r: Reading, sampleImageUrl?: string) => {
    stopCamera();
    scanJobIdRef.current++;
    setReading(r);
    setTouched({});
    setPackagingTouched(false);
    setQuickQuery('');
    clearTemporaryPhoto();
    if (sampleImageUrl) {
      setPhotoUrl(sampleImageUrl);
    }
    setScanStatus('AI membaca kemasan asli & memprediksi jenis wadah…');
    setPhase('reading');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setPhotoUrl(null);
      setPhase('form');
    }, 1300);
  };

  const runRealPhotoAnalysis = useCallback(
    async (input: Blob | HTMLCanvasElement, previewUrl: string | null, source: Source, fileName = '') => {
      stopCamera();
      const jobId = ++scanJobIdRef.current;
      window.clearTimeout(timer.current);
      clearTemporaryPhoto();
      if (previewUrl) {
        photoRef.current = previewUrl;
        setPhotoUrl(previewUrl);
      }
      setScanStatus('Memproses citra & mengenali bentuk kemasan…');
      setPhase('reading');

      try {
        const res = await analyzePackagingPhoto(
          input,
          (msg) => {
            if (scanJobIdRef.current === jobId) setScanStatus(msg);
          },
          fileName,
        );
        if (scanJobIdRef.current !== jobId) return;
        finishScanToForm(readingFromScanResult(res, source), res.detectedQrCode, res.detectedQtyGiven);
      } catch {
        if (scanJobIdRef.current !== jobId) return;
        showToast('Gagal memproses foto, silakan isi atau coba foto ulang');
        const fallbackProduct = PRODUCTS[10];
        finishScanToForm({
          product: fallbackProduct,
          glossy: false,
          source,
          values: { name: '', active: '', strength: '', form: 'Tablet', batch: '', expiry: '' },
          confidence: {
            name: 'periksa',
            active: 'periksa',
            strength: 'periksa',
            form: 'periksa',
            batch: 'periksa',
            expiry: 'periksa',
          },
          hints: {
            name: 'Foto tidak dapat dibaca otomatis — silakan ketik nama obat.',
            active: 'Ketik zat aktif sesuai kemasan.',
          },
          packaging: {
            kind: 'Dus + Blister / Strip',
            confidence: 'periksa',
            cues: ['Mohon pilih jenis kemasan secara manual'],
          },
        });
      }
    },
    [clearTemporaryPhoto, finishScanToForm, showToast, stopCamera],
  );

  const openLiveCamera = useCallback(
    async (mode: 'photo' | 'barcode', nextFacing = facingMode) => {
      stopCamera();
      setCameraError(null);
      setCameraMode(mode);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraMode(null);
        setCameraError('Browser ini tidak mendukung akses kamera langsung. Gunakan tombol Unggah / Ambil Foto.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: nextFacing },
            width: { ideal: 1280 },
            height: { ideal: 880 },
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
        setCameraMode(null);
        setCameraError('Izin kamera belum diberikan atau kamera tidak tersedia. Anda tetap bisa mengunggah foto kemasan.');
      }
    },
    [facingMode, stopCamera],
  );

  // Attach stream if video element mounts right after cameraMode switches
  useEffect(() => {
    if (cameraMode && streamRef.current && videoRef.current && videoRef.current.srcObject !== streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraMode, cameraReady]);

  // Continuous live barcode / QR 2D scanning loop when in barcode mode
  useEffect(() => {
    if (phase !== 'camera' || cameraMode !== 'barcode' || !cameraReady) return;
    let busy = false;
    const scanCanvas = document.createElement('canvas');

    barcodeLoopRef.current = window.setInterval(async () => {
      if (busy) return;
      const video = videoRef.current;
      if (!video || video.readyState < 2 || video.videoWidth === 0) return;
      busy = true;
      try {
        const scale = Math.min(1, 720 / Math.max(video.videoWidth, video.videoHeight));
        scanCanvas.width = Math.round(video.videoWidth * scale);
        scanCanvas.height = Math.round(video.videoHeight * scale);
        scanCanvas.getContext('2d')?.drawImage(video, 0, 0, scanCanvas.width, scanCanvas.height);
        const code = await detectBarcodeFromCanvas(scanCanvas);
        if (code) {
          stopCamera();
          const parsed = buildResultFromBarcodePayload(code);
          finishScanToForm(readingFromScanResult(parsed, 'barcode'), parsed.detectedQrCode, parsed.detectedQtyGiven);
          showToast('Kode berhasil dipindai');
        }
      } finally {
        busy = false;
      }
    }, 320);

    return () => {
      window.clearInterval(barcodeLoopRef.current);
      barcodeLoopRef.current = undefined;
    };
  }, [cameraMode, cameraReady, finishScanToForm, phase, showToast, stopCamera]);

  const captureFromLiveVideo = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    const canvas = document.createElement('canvas');
    const maxDim = 1280;
    const scale = Math.max(video.videoWidth, video.videoHeight) > maxDim
      ? maxDim / Math.max(video.videoWidth, video.videoHeight)
      : 1;
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        const preview = blob ? URL.createObjectURL(blob) : null;
        void runRealPhotoAnalysis(canvas, preview, 'kamera');
      },
      'image/jpeg',
      0.9,
    );
  };

  const toggleFacingMode = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    if (cameraMode) {
      void openLiveCamera(cameraMode, next);
    }
  };

  const onFileSelected = (e: ChangeEvent<HTMLInputElement>, source: Source) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const preview = URL.createObjectURL(file);
    void runRealPhotoAnalysis(file, preview, source, file.name);
  };

  const setField = (k: AiFieldKey, v: string) => {
    if (!reading) return;
    setReading({ ...reading, values: { ...reading.values, [k]: v } });
    setTouched((t) => ({ ...t, [k]: true }));
  };

  const setPackagingKind = (kind: PackagingKind) => {
    if (!reading) return;
    setReading({
      ...reading,
      glossy: kind === 'Blister / Strip Aluminium–PVC' || kind === 'Blister Kosong (Tanpa Sisa Obat)',
      packaging: {
        ...reading.packaging,
        kind,
      },
    });
    setPackagingTouched(true);
  };

  const applyCandidate = (cand: MedicineCandidate) => {
    if (!reading) return;
    const nextName = cand.tradeName || cand.product.name;
    setReading({
      ...reading,
      product: cand.product,
      values: {
        ...reading.values,
        name: nextName,
        active: cand.product.active,
        strength: cand.product.strength || reading.values.strength,
        form: cand.product.form || reading.values.form,
      },
    });
    setTouched((t) => ({ ...t, name: true, active: true, strength: true, form: true }));
    setQuickQuery('');
    showToast(`Dipilih: ${nextName}`);
  };

  const quickResults = useMemo(() => searchIndonesianMedicines(quickQuery, 6), [quickQuery]);

  const openVisionSettings = () => {
    setVisionDraftKey(visionKey);
    setVisionSheet(true);
  };

  const saveVisionSettings = (nextKey: string) => {
    const cleaned = nextKey.trim();
    setSavedVisionApiKey(cleaned);
    setVisionKey(cleaned);
    setVisionDraftKey(cleaned);
    setVisionSheet(false);
    showToast(cleaned ? 'AI Vision Multimodal diaktifkan' : 'Kembali ke OCR Lokal Multi-Arah');
  };

  const filteredMarketPhotos = useMemo(() => {
    const q = iotCatalogQuery.trim().toLowerCase();
    if (!q) return REAL_MEDICINE_IMAGES;
    return REAL_MEDICINE_IMAGES.filter(
      (item) =>
        item.tradeName.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.toLowerCase().includes(q)),
    );
  }, [iotCatalogQuery]);

  const captureFromIotEndpoint = async () => {
    const target = iotCamUrl.trim();
    if (!target) return;
    setIotBusy(true);
    setIotError(null);
    try {
      localStorage.setItem('sisa-iot-cam-url', target);
    } catch {
      /* ignore */
    }
    try {
      const sep = target.includes('?') ? '&' : '?';
      const resp = await fetch(`${target}${sep}_t=${Date.now()}`, { cache: 'no-store' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const blob = await resp.blob();
      if (!blob.type.startsWith('image/') && blob.size < 1000) {
        throw new Error('Respons bukan berkas gambar');
      }
      const preview = URL.createObjectURL(blob);
      setIotSheet(false);
      void runRealPhotoAnalysis(blob, preview, 'iot', 'iot-dropbox.jpg');
    } catch {
      setIotError(
        'Kamera IoT belum merespons atau diblokir CORS jaringan lokal. Pastikan ESP32-CAM / IP Webcam satu Wi-Fi dan mengizinkan header Access-Control-Allow-Origin: *, atau uji lewat 87 foto obat asli di bawah.',
      );
    } finally {
      setIotBusy(false);
    }
  };

  const scanBundledMarketPhoto = async (item: RealMedicineImageEntry) => {
    setIotBusy(true);
    setIotError(null);
    try {
      const resp = await fetch(item.url);
      if (!resp.ok) throw new Error('Gagal memuat gambar');
      const blob = await resp.blob();
      const preview = URL.createObjectURL(blob);
      setIotSheet(false);
      // Jalankan mesin OCR + pencocokan visual nyata pada foto asli tanpa membocorkan slug lewat fileNameHint
      void runRealPhotoAnalysis(blob, preview, 'iot', '');
    } catch {
      setIotError('Gagal memuat foto katalog obat.');
    } finally {
      setIotBusy(false);
    }
  };

  // Klasifikasi deterministik dari tabel ATC (bukan AI), responsif terhadap koreksi zat aktif/nama dagang.
  const matched = useMemo(
    () =>
      reading
        ? resolveProductFromFields(reading.values.active, reading.values.name, reading.values.form, reading.product)
        : null,
    [reading],
  );
  const cls = matched ? classifyAtc(matched.atc) : null;
  const received = qtyReceived === '' ? null : Number(qtyReceived);
  const left = qtyLeft === '' ? NaN : Number(qtyLeft);
  const leftTooBig = received !== null && Number.isFinite(left) && left > received;
  const pct = received && Number.isFinite(left) ? Math.round((left / received) * 100) : null;
  const largeLeftover = Boolean(matched?.antibiotic && pct !== null && pct >= 50);
  const expired = reading ? expiryIsPast(reading.values.expiry, new Date()) : false;
  const needCheck = reading
    ? FIELD_ORDER.filter((k) => reading.confidence[k] === 'periksa' && !touched[k]).length +
      (reading.packaging.confidence === 'periksa' && !packagingTouched ? 1 : 0)
    : 0;

  const cegahList = useMemo(
    () => entries.filter((e): e is CegahEntry => e.pillar === 'CEGAH').slice(0, 6),
    [entries],
  );

  const save = (next = '/apoteker') => {
    if (!reading || !matched || !cls || !reason || !Number.isFinite(left)) return;
    const id = `u-${Date.now()}`;
    const e: PilahEntry = {
      id,
      pillar: 'PILAH',
      date: new Date().toISOString(),
      region: OWN_PHARMACY.region,
      kecamatan,
      pharmacyId: OWN_PHARMACY.id,
      pharmacyName: OWN_PHARMACY.name,
      productId: matched.id,
      name: reading.values.name.trim() || matched.name,
      active: reading.values.active.trim() || matched.active,
      strength: reading.values.strength.trim() || matched.strength,
      form: reading.values.form.trim() || matched.form,
      batch: reading.values.batch.trim() || '—',
      expiry: reading.values.expiry.trim() || '—',
      expired,
      atc: matched.atc,
      risk: cls.risk,
      container: cls.container,
      qtyReceived: received,
      qtyLeft: left,
      reason,
      primaryKg: estimatePrimaryKg(matched, left),
      secondaryKg:
        reading.packaging.kind === 'Dus Karton (Kemasan Sekunder)' || reading.packaging.kind === 'Dus + Blister / Strip'
          ? SECONDARY_KG
          : 0,
      qrCode: qrCode ?? undefined,
      checkedFields: Object.keys(touched).length + (packagingTouched ? 1 : 0),
      packagingType: reading.packaging.kind,
    };
    addEntry(e);
    showToast('Tersimpan · ±30 detik');
    if (next === 'meso') nav(`/segera/efek-samping?entry=${id}`);
    else if (next === 'qrpoin') nav(`/apoteker/riwayat/${id}?qrpoin=1`);
    else nav(next);
  };

  const back = () => {
    if (phase === 'reading') {
      scanJobIdRef.current++;
      window.clearTimeout(timer.current);
      clearTemporaryPhoto();
      setPhase('camera');
    } else if (phase === 'form') {
      setPhase('camera');
    } else if (phase === 'questions') {
      setPhase('form');
    } else if (phase === 'result') {
      setPhase('questions');
    } else {
      stopCamera();
      nav('/apoteker');
    }
  };

  const header = <AppHeader title="Catat Obat Sisa" chip={<PillarChip pillar="PILAH" />} onBack={back} />;
  const stepper = <Stepper steps={STEPS} current={PHASE_STEP[phase]} />;
  const visionOverlay = visionSheet ? (
    <Sheet title="Mesin AI Pembaca Kemasan" onClose={() => setVisionSheet(false)}>
      <div className="-mt-1 space-y-3 text-small">
        <div className="rounded-input bg-surface p-3 text-ink-2">
          <p className="font-semibold text-deep">1. OCR Multi-Orientasi + Kamus 220+ Obat (Bawaan)</p>
          <p className="mt-0.5">
            Berjalan langsung di perangkat tanpa kunci API. Membaca foto tegak/miring/terbalik serta tulisan putih di atas blok
            warna merek obat Indonesia.
          </p>
        </div>
        <div className="rounded-input border border-mid/30 bg-tint p-3 text-ink-2">
          <p className="font-semibold text-deep">2. AI Vision Multimodal — Gemini 2.5 Flash (Opsional)</p>
          <p className="mt-0.5">
            Sangat disarankan untuk foto asli blister kusut, foil mengilap, botol melengkung, atau logo merek bergaya dekoratif.
            Kunci API hanya disimpan di peramban perangkat ini (<span className="font-mono">localStorage</span>) dan foto tetap
            langsung dihapus setelah dibaca.
          </p>
        </div>
        <div>
          <label htmlFor="gemini-key" className="mb-1 block text-label text-ink-2">
            Google Gemini API Key (AIza…)
          </label>
          <input
            id="gemini-key"
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder="Tempel kunci API Google AI Studio (AIzaSy…)"
            value={visionDraftKey}
            onChange={(e) => setVisionDraftKey(e.target.value)}
            className="input font-mono text-[13px]"
          />
        </div>
        <div className="grid grid-cols-1 gap-2 pt-1">
          <Button
            block
            variant="gradient"
            icon={<Sparkles size={17} />}
            disabled={!visionDraftKey.trim()}
            onClick={() => saveVisionSettings(visionDraftKey)}
          >
            Simpan & Aktifkan AI Vision
          </Button>
          {visionKey && (
            <Button
              block
              variant="secondary"
              size="sm"
              onClick={() => saveVisionSettings('')}
            >
              Hapus Kunci (Gunakan OCR Lokal)
            </Button>
          )}
        </div>
      </div>
    </Sheet>
  ) : null;

  const iotOverlay = iotSheet ? (
    <Sheet
      title="Kamera IoT & 87 Foto Obat Pasaran"
      onClose={() => {
        setIotSheet(false);
        setIotError(null);
      }}
    >
      <div className="-mt-1 space-y-3.5 text-small">
        <div className="space-y-2 rounded-input border border-line bg-surface p-3">
          <div className="flex items-center gap-2">
            <Wifi size={15} className="shrink-0 text-mid" />
            <p className="font-semibold text-deep">Sensor Kamera Drop-Box IoT (ESP32-CAM / IP Cam)</p>
          </div>
          <p className="text-[12px] text-ink-2">
            Hubungkan URL snapshot HTTP dari kamera kotak pintar PILAH (mis. <span className="font-mono">http://192.168.1.50/capture</span>{' '}
            atau aplikasi IP Webcam <span className="font-mono">:8080/shot.jpg</span>).
          </p>
          <div className="flex gap-2">
            <input
              type="url"
              value={iotCamUrl}
              onChange={(e) => setIotCamUrl(e.target.value)}
              placeholder="http://192.168.1.50/capture"
              className="input h-10 flex-1 font-mono text-[12px]"
            />
            <Button
              size="sm"
              disabled={!iotCamUrl.trim() || iotBusy}
              onClick={() => void captureFromIotEndpoint()}
            >
              {iotBusy ? '…' : 'Ambil'}
            </Button>
          </div>
          {iotError && (
            <p className="flex items-start gap-1.5 rounded-input bg-warn-bg p-2 text-[11px] text-ink">
              <TriangleAlert size={14} className="mt-0.5 shrink-0 text-warn" />
              <span>{iotError}</span>
            </p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <p className="font-semibold text-deep">Katalog 87 Foto Asli Pasaran Indonesia</p>
            <span className="rounded-full bg-tint px-2 py-0.5 text-[10px] font-semibold text-mid">
              Ketuk → Scan AI Nyata
            </span>
          </div>
          <div className="relative mb-2">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-2" />
            <input
              type="text"
              value={iotCatalogQuery}
              onChange={(e) => setIotCatalogQuery(e.target.value)}
              placeholder="Cari foto asli (Sanmol, Promag, Bodrex, Panadol, Amoxsan…)"
              className="input h-9 pl-8 pr-7 text-[12px]"
            />
            {iotCatalogQuery && (
              <button
                type="button"
                aria-label="Hapus pencarian katalog"
                onClick={() => setIotCatalogQuery('')}
                className="absolute right-2 top-1/2 grid h-5 w-5 -translate-y-1/2 place-items-center rounded-full text-ink-2"
              >
                <X size={12} />
              </button>
            )}
          </div>
          <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto pr-0.5">
            {filteredMarketPhotos.map((item) => (
              <button
                key={item.slug}
                type="button"
                disabled={iotBusy}
                onClick={() => void scanBundledMarketPhoto(item)}
                className="flex flex-col items-center rounded-input border border-line bg-card p-1.5 text-center transition active:bg-tint"
              >
                <div className="flex h-14 w-full items-center justify-center overflow-hidden rounded bg-white p-0.5">
                  <img src={item.url} alt={item.tradeName} loading="lazy" className="h-full w-full object-contain" />
                </div>
                <span className="mt-1 w-full truncate text-[11px] font-medium text-ink">{item.tradeName}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </Sheet>
  ) : null;

  // ——— 1. Kamera & Unggah Foto Nyata ———
  if (phase === 'camera') {
    return (
      <Screen header={header} overlay={visionOverlay || iotOverlay}>
        {stepper}
        <div className="px-5 pb-6 pt-4">
          <div className="mb-2.5 flex items-center justify-between gap-2 rounded-input border border-line bg-card px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <Sparkles size={15} className="shrink-0 text-mid" />
              <span className="truncate text-[12px] font-medium text-ink">
                {visionKey ? 'AI Vision Multimodal + 220+ Obat' : 'OCR Multi-Arah · 220+ Obat Indonesia'}
              </span>
            </div>
            <button
              type="button"
              onClick={openVisionSettings}
              className={cx(
                'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition',
                visionKey ? 'bg-tint text-mid' : 'border border-mid/35 bg-surface text-deep active:bg-tint',
              )}
            >
              <KeyRound size={12} />
              {visionKey ? 'AI Vision Aktif' : 'Mode AI Vision'}
            </button>
          </div>

          <Viewfinder
            scanning={Boolean(cameraMode)}
            caption={
              cameraMode === 'barcode'
                ? 'Arahkan kode QR SISA / barcode 2D ke tengah'
                : cameraMode === 'photo'
                  ? 'Posisikan teks & bentuk kemasan terlihat jelas'
                  : 'Pindai foto kemasan asli atau barcode 2D'
            }
          >
            {cameraMode ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute right-3 top-3 z-10 flex gap-1.5">
                  <button
                    type="button"
                    onClick={toggleFacingMode}
                    aria-label="Ganti kamera depan atau belakang"
                    className="grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-deep/75 text-white backdrop-blur-sm active:scale-95"
                  >
                    <RefreshCw size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    aria-label="Tutup kamera"
                    className="grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-deep/75 text-white backdrop-blur-sm active:scale-95"
                  >
                    <X size={17} />
                  </button>
                </div>
              </>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center">
                <Camera size={42} className="text-white/45" strokeWidth={1.5} />
                <p className="text-[12px] text-white/75">
                  {visionKey
                    ? 'AI Vision Multimodal siap mengenali merek, zat aktif, dosis & jenis kemasan dari foto asli'
                    : 'Deteksi otomatis kemasan (blister, dus, botol, tube, sachet) & OCR multi-arah 220+ obat Indonesia'}
                </p>
              </div>
            )}
          </Viewfinder>

          {cameraError && (
            <div className="mt-2.5 flex items-start gap-2 rounded-input bg-warn-bg p-3 text-small text-ink">
              <TriangleAlert size={16} className="mt-0.5 shrink-0 text-warn" />
              <span>{cameraError}</span>
            </div>
          )}

          {cameraMode === 'photo' && (
            <div className="mt-3 grid grid-cols-1 gap-2">
              <Button
                variant="gradient"
                block
                disabled={!cameraReady}
                icon={<Camera size={18} />}
                onClick={captureFromLiveVideo}
              >
                {cameraReady ? 'Ambil Foto & Prediksi Kemasan' : 'Menyalakan kamera…'}
              </Button>
            </div>
          )}

          {cameraMode === 'barcode' && (
            <div className="mt-3 grid grid-cols-1 gap-2">
              <Button
                variant="secondary"
                size="sm"
                block
                icon={<ScanBarcode size={18} />}
                onClick={() => startSimulated(readingFromSimulatedBarcode())}
              >
                Tidak ada kode fisik? Gunakan contoh barcode 2D
              </Button>
            </div>
          )}

          <div className="mt-3 grid grid-cols-2 gap-2">
            {cameraMode !== 'photo' ? (
              <Button
                variant="primary"
                size="sm"
                block
                icon={<Camera size={17} />}
                onClick={() => void openLiveCamera('photo')}
              >
                Kamera langsung
              </Button>
            ) : (
              <Button variant="secondary" size="sm" block icon={<X size={17} />} onClick={stopCamera}>
                Tutup kamera
              </Button>
            )}

            <label className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-btn border-[1.5px] border-mid bg-card px-3 text-[13px] font-semibold text-mid transition active:bg-tint">
              <ImageUp size={17} strokeWidth={2} />
              Unggah foto
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => onFileSelected(e, 'galeri')}
              />
            </label>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2">
            <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-btn border border-line bg-surface px-2.5 text-[12px] font-medium text-deep transition active:bg-tint">
              <Camera size={15} strokeWidth={2} />
              Kamera sistem HP
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                onChange={(e) => onFileSelected(e, 'kamera')}
              />
            </label>

            <button
              type="button"
              onClick={() =>
                cameraMode === 'barcode'
                  ? startSimulated(readingFromSimulatedBarcode())
                  : void openLiveCamera('barcode')
              }
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-btn border border-line bg-surface px-2.5 text-[12px] font-medium text-deep transition active:bg-tint"
            >
              <ScanBarcode size={15} />
              Pindai barcode / QR
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIotSheet(true)}
            className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-btn border border-mid/35 bg-tint px-3 text-[12px] font-semibold text-deep transition active:bg-tint-2"
          >
            <Wifi size={15} className="text-mid" />
            Kamera IoT Drop-Box & Uji Scan 87 Foto Obat Asli Pasaran
          </button>

          <div className="mt-5 flex items-baseline justify-between gap-2">
            <h2 className="text-h2 text-deep">Foto kemasan asli pasaran</h2>
            <span className="text-[11px] font-medium text-mid">87 foto nyata + fallback ilustrasi</span>
          </div>
          <p className="text-small text-ink-2">
            Ketuk kemasan asli di bawah untuk demo cepat, atau buka katalog 87 obat pasaran di atas untuk uji scan OCR nyata.
          </p>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {SAMPLE_PHOTOS.map((s) => {
              const p = productById(s.productId)!;
              const label = s.displayName || p.name;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => startSimulated(readingFromSample(s, 'contoh'), s.imageUrl)}
                  className="card flex flex-col items-center px-1 pb-2 pt-1 transition duration-200 active:shadow-lift"
                >
                  <PackIllustration
                    product={p}
                    customTradeName={label}
                    imageOverride={s.imageUrl}
                    glossy={s.glossy}
                    className="h-14 w-full"
                  />
                  <span className="mt-1 w-full truncate text-center text-[11px] font-medium leading-4 text-ink">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </Screen>
    );
  }

  // ——— 2. AI membaca… ———
  if (phase === 'reading') {
    return (
      <Screen header={header}>
        {stepper}
        <div className="px-5 pb-6 pt-4">
          <Viewfinder caption="Menganalisis kemasan…">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt="Foto kemasan yang sedang dipindai"
                className="absolute inset-0 h-full w-full bg-white object-contain p-2"
              />
            ) : reading ? (
              <div className="absolute inset-0 grid place-items-center bg-tint">
                <PackIllustration
                  product={reading.product}
                  customTradeName={reading.values.name}
                  glossy={reading.glossy}
                  className="h-[78%] w-[78%]"
                />
              </div>
            ) : null}
          </Viewfinder>
          <div className="mt-5 flex items-center gap-2 text-body font-medium text-deep" role="status">
            <Sparkles size={18} className="shrink-0 text-mid" />
            <span>{scanStatus}</span>
          </div>
          <div className="mt-4 space-y-4" aria-hidden>
            {FIELD_ORDER.map((k) => (
              <div key={k}>
                <div className="skeleton h-3 w-24" />
                <div className="skeleton mt-2 h-12 w-full" />
              </div>
            ))}
          </div>
        </div>
      </Screen>
    );
  }

  if (!reading || !matched || !cls) return null;

  const packInfo = PACKAGING_CATALOG[reading.packaging.kind];
  const packagingTagState: 'yakin' | 'periksa' | 'diperiksa' =
    reading.packaging.confidence === 'periksa' ? (packagingTouched ? 'diperiksa' : 'periksa') : 'yakin';

  // ——— 3. Formulir hasil AI & Prediksi Kemasan ———
  if (phase === 'form') {
    return (
      <Screen
        header={header}
        overlay={visionOverlay}
        footer={
          <Button block icon={<CheckCircle2 size={18} />} onClick={() => setPhase('questions')}>
            Saya sudah memeriksa
          </Button>
        }
      >
        {stepper}
        <div className="space-y-4 px-5 pb-6 pt-4">
          <div className="card flex items-center gap-3 p-3">
            <div className="grid h-16 w-20 shrink-0 place-items-center rounded-input bg-tint p-0.5">
              <PackIllustration
                product={matched}
                customTradeName={reading.values.name}
                glossy={reading.glossy}
                className="h-14 w-[72px]"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-h2 text-deep">Hasil bacaan & prediksi</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-tint px-2 py-0.5 text-[11px] font-medium text-mid">{SOURCE_LABEL[reading.source]}</span>
                {reading.engineUsed === 'vision-ai' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-deep px-2 py-0.5 text-[11px] font-medium text-white">
                    <Sparkles size={10} /> AI Vision
                  </span>
                )}
                {reading.engineUsed === 'local-ocr' && (
                  <span className="rounded-full border border-line bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-2">
                    OCR Multi-Arah
                  </span>
                )}
                {reading.source !== 'barcode' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-tint px-2 py-0.5 text-[11px] font-medium text-ink-2">
                    <Trash2 size={11} /> Foto sudah dihapus
                  </span>
                )}
              </div>
              {reading.engineUsed === 'local-ocr' && !visionKey && (
                <button
                  type="button"
                  onClick={openVisionSettings}
                  className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-mid underline decoration-mid/40 underline-offset-2"
                >
                  <KeyRound size={11} /> Foto blister/logo sulit? Aktifkan AI Vision
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-card bg-deep p-4 text-white">
            <Sparkles size={20} className="shrink-0 text-light" />
            <p className="text-body font-medium">AI membantu membaca, apoteker yang memutuskan.</p>
          </div>

          {/* Kartu Prediksi Jenis Kemasan */}
          <section className="card space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-tint-2 text-mid">
                  <Layers size={17} />
                </span>
                <div>
                  <p className="text-label text-ink-2">Prediksi jenis kemasan</p>
                  <p className="text-small font-semibold text-deep">{packInfo.layer}</p>
                </div>
              </div>
              <ConfidenceTag state={packagingTagState} />
            </div>

            <div>
              <label htmlFor="jenis-kemasan" className="sr-only">
                Jenis kemasan
              </label>
              <select
                id="jenis-kemasan"
                value={reading.packaging.kind}
                onChange={(e) => setPackagingKind(e.target.value as PackagingKind)}
                className={cx(
                  'input font-medium',
                  packagingTagState === 'periksa' && 'border-warn bg-warn-bg focus:border-mid',
                )}
              >
                {PACKAGING_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-input bg-surface p-3 text-small">
              <p className="font-medium text-ink">Material: {packInfo.material}</p>
              <p className="mt-1 text-ink-2">{packInfo.sortingAdvice}</p>
              {reading.packaging.cues.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {reading.packaging.cues.map((cue) => (
                    <span key={cue} className="rounded-full border border-line bg-card px-2 py-0.5 text-[11px] text-ink-2">
                      {cue}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {packInfo.isEmptyBlister && (
              <div className="space-y-2 rounded-input bg-warn-bg p-3 text-small text-ink">
                <p className="flex items-start gap-2">
                  <Recycle size={16} className="mt-0.5 shrink-0 text-mid" />
                  <span>
                    Kemasan terprediksi sebagai <b>blister kosong</b>. Bila memang tidak ada sisa obat di dalamnya, gunakan jalur{' '}
                    <b>OLAH</b>.
                  </span>
                </p>
                <Button variant="secondary" size="sm" block onClick={() => nav('/apoteker/olah')}>
                  Pindah ke Setor Blister Kosong (OLAH)
                </Button>
              </div>
            )}
          </section>

          <div className="flex items-center justify-between gap-3 text-small">
            <span className="text-ink-2">Ketuk kolom untuk mengoreksi identitas obat.</span>
            {needCheck > 0 ? (
              <span className="shrink-0 rounded-full bg-warn-bg px-2 py-0.5 text-label text-ink ring-1 ring-inset ring-warn">
                {needCheck} perlu diperiksa
              </span>
            ) : (
              <span className="shrink-0 rounded-full bg-tint px-2 py-0.5 text-label text-mid">Semua siap</span>
            )}
          </div>

          {/* Kandidat terdeteksi & pencarian cepat 220+ obat Indonesia */}
          <section className="card space-y-3 p-3.5">
            {reading.candidates && reading.candidates.length > 0 && (
              <div>
                <p className="mb-1.5 text-label text-ink-2">Kandidat obat terdeteksi (ketuk untuk isi otomatis)</p>
                <div className="flex flex-wrap gap-1.5">
                  {reading.candidates.map((cand) => {
                    const activeChoice =
                      reading.values.name.trim().toLowerCase() === (cand.tradeName || cand.product.name).trim().toLowerCase();
                    return (
                      <button
                        key={`${cand.product.id}-${cand.tradeName}`}
                        type="button"
                        onClick={() => applyCandidate(cand)}
                        className={cx(
                          'rounded-btn border px-2.5 py-1.5 text-left transition',
                          activeChoice
                            ? 'border-mid bg-tint text-deep'
                            : 'border-line bg-surface text-ink active:bg-tint',
                        )}
                      >
                        <span className="block text-[12px] font-semibold leading-tight">{cand.tradeName}</span>
                        <span className="block text-[10px] text-ink-2">
                          {cand.product.active} · {cand.product.strength}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label htmlFor="quick-med-search" className="mb-1 block text-label text-ink-2">
                Cari cepat dari 220+ obat & merek Indonesia
              </label>
              <div className="relative">
                <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-2" />
                <input
                  id="quick-med-search"
                  type="text"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder="Ketik merek/generik (mis. Promag, Panadol, Amoxsan, OBH…)"
                  className="input h-10 pl-9 pr-8 text-[13px]"
                />
                {quickQuery && (
                  <button
                    type="button"
                    aria-label="Bersihkan pencarian"
                    onClick={() => setQuickQuery('')}
                    className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-ink-2 active:bg-tint"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
              {quickResults.length > 0 && (
                <div className="mt-2 divide-y divide-line overflow-hidden rounded-input border border-line bg-surface">
                  {quickResults.map((cand) => (
                    <button
                      key={`q-${cand.product.id}-${cand.tradeName}`}
                      type="button"
                      onClick={() => applyCandidate(cand)}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-small transition active:bg-tint"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-deep">
                          {cand.tradeName}{' '}
                          <span className="font-normal text-ink-2">({cand.product.strength})</span>
                        </span>
                        <span className="block truncate text-[11px] text-ink-2">{cand.reason}</span>
                      </span>
                      <span className="shrink-0 rounded-full bg-tint px-2 py-0.5 font-mono text-[10px] font-semibold text-mid">
                        {cand.product.atc}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          <div className="card space-y-4 p-4">
            {FIELD_ORDER.map((k) => (
              <ConfidenceField
                key={k}
                label={AI_FIELD_LABELS[k]}
                value={reading.values[k]}
                confidence={reading.confidence[k]}
                touched={Boolean(touched[k])}
                hint={reading.hints[k]}
                onChange={(v) => setField(k, v)}
              />
            ))}
          </div>

          {reading.ocrRawText && (
            <details className="card p-3.5 text-small">
              <summary className="cursor-pointer font-medium text-deep">
                Lihat teks mentah hasil pindaian kamera/OCR
              </summary>
              <pre className="mt-2 max-h-36 overflow-auto whitespace-pre-wrap break-words rounded-input bg-surface p-2.5 font-mono text-[11px] text-ink-2">
                {reading.ocrRawText}
              </pre>
            </details>
          )}

          <div className="flex gap-3 rounded-card bg-tint p-4">
            <Lock size={18} className="mt-0.5 shrink-0 text-mid" />
            <p className="text-small text-ink-2">
              <b className="font-semibold text-ink">Tanpa nama dan nomor telepon. Foto dihapus setelah dibaca.</b> Yang disimpan: jenis
              kemasan, zat aktif, golongan, kekuatan, sisa/jumlah diterima, status kedaluwarsa, alasan, kecamatan, tanggal.
            </p>
          </div>
        </div>
      </Screen>
    );
  }

  // ——— 4. Pertanyaan ke warga ———
  if (phase === 'questions') {
    const displayName = reading.values.name.trim() || matched.name;
    const displayActive = reading.values.active.trim() || matched.active;
    return (
      <Screen
        header={header}
        footer={
          <Button block disabled={!Number.isFinite(left) || !reason} onClick={() => setPhase('result')}>
            Lihat klasifikasi
          </Button>
        }
        overlay={
          qrSheet && (
            <Sheet
              title="Pindai / Pilih QR SISA pasien"
              onClose={() => {
                stopSheetScanner();
                setQrSheet(false);
              }}
            >
              <p className="-mt-2 mb-3 text-small text-ink-2">
                Arahkan kamera ke struk QR CEGAH yang dibawa warga, unggah foto QR, atau pilih cepat dari entri CEGAH terakhir.
              </p>

              {sheetScanning ? (
                <div className="mb-3 space-y-2">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-card bg-deep">
                    <video ref={sheetVideoRef} autoPlay playsInline muted className="h-full w-full object-cover" />
                    <span className="pointer-events-none absolute left-6 right-6 h-0.5 animate-scan rounded-full bg-light shadow-[0_0_12px_2px_rgba(95,211,188,0.7)]" />
                  </div>
                  <Button variant="secondary" size="sm" block icon={<X size={16} />} onClick={stopSheetScanner}>
                    Tutup kamera QR
                  </Button>
                </div>
              ) : (
                <div className="mb-3 grid grid-cols-2 gap-2">
                  <Button variant="primary" size="sm" block icon={<Camera size={16} />} onClick={() => void startSheetScanner()}>
                    Kamera QR
                  </Button>
                  <label className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-btn border-[1.5px] border-mid bg-card px-3 text-[13px] font-semibold text-mid transition active:bg-tint">
                    <ImageUp size={16} />
                    Foto QR
                    <input type="file" accept="image/*" className="sr-only" onChange={onQrImageUpload} />
                  </label>
                </div>
              )}

              {sheetScanError && (
                <div className="mb-3 flex items-start gap-2 rounded-input bg-warn-bg p-2.5 text-small text-ink">
                  <TriangleAlert size={15} className="mt-0.5 shrink-0 text-warn" />
                  <span>{sheetScanError}</span>
                </div>
              )}

              <p className="mb-1.5 text-label text-ink-2">Entri CEGAH terakhir</p>
              <div className="max-h-52 divide-y divide-line overflow-y-auto rounded-card border border-line">
                {cegahList.map((c) => {
                  const p = productById(c.productId);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        stopSheetScanner();
                        setQtyReceived(String(c.qtyGiven));
                        setQrCode(c.code);
                        setQrSheet(false);
                      }}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-tint"
                    >
                      <QrCode size={22} className="shrink-0 text-mid" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-mono text-[14px] font-semibold text-deep">{c.code}</span>
                        <span className="block truncate text-small text-ink-2">
                          {p?.name} · {c.qtyGiven} {p?.unit} · {fmtDateShort(c.date)}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </Sheet>
          )
        }
      >
        {stepper}
        <div className="space-y-4 px-5 pb-6 pt-4">
          <div className="flex items-center gap-3">
            <PackIllustration
              product={matched}
              customTradeName={reading.values.name}
              glossy={reading.glossy}
              className="h-10 w-12 shrink-0 border border-line"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-small text-ink-2">
                <b className="text-ink">{displayName}</b> · {displayActive} {reading.values.strength}
              </p>
              <p className="truncate text-[11px] text-mid">{reading.packaging.kind}</p>
            </div>
          </div>

          <section className="card space-y-3 p-4">
            <NumberField
              label="Berapa jumlah yang dulu diterima?"
              value={qtyReceived}
              onChange={(v) => {
                setQtyReceived(v);
                setQrCode(null);
              }}
              unit={matched.unit}
              placeholder="—"
            />
            {qrCode ? (
              <div className="flex items-center gap-2 rounded-input bg-tint px-3 py-2 text-small text-ink">
                <QrCode size={16} className="text-mid" />
                Terisi dari QR <b className="font-mono">{qrCode}</b>
                <button
                  type="button"
                  aria-label="Lepas QR"
                  onClick={() => setQrCode(null)}
                  className="ml-auto grid h-8 w-8 place-items-center rounded-full text-ink-2 active:bg-tint-2"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <Button variant="secondary" size="sm" block icon={<QrCode size={18} />} onClick={() => setQrSheet(true)}>
                Ada QR SISA
              </Button>
            )}
          </section>

          <section className="card p-4">
            <NumberField label="Berapa sisa sekarang?" value={qtyLeft} onChange={setQtyLeft} unit={matched.unit} placeholder="—" />
            {leftTooBig && (
              <p className="mt-2 flex items-center gap-1.5 text-small text-ink">
                <TriangleAlert size={14} className="text-warn" /> Sisa lebih besar dari jumlah diterima. Periksa kembali.
              </p>
            )}
          </section>

          <section className="card p-4">
            <p className="mb-2 text-label text-ink-2">Kenapa tidak dihabiskan?</p>
            <div className="grid grid-cols-2 gap-2">
              {REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={reason === r}
                  onClick={() => setReason(r)}
                  className={cx(
                    'min-h-[52px] rounded-btn border-[1.5px] px-3 text-[14px] font-medium transition duration-200',
                    reason === r ? 'border-mid bg-mid text-white' : 'border-line bg-card text-ink active:bg-tint',
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
          </section>

          <section className="card p-4">
            <label htmlFor="kec" className="mb-1.5 block text-label text-ink-2">
              Kecamatan tempat tinggal (tanpa alamat)
            </label>
            <select id="kec" value={kecamatan} onChange={(e) => setKecamatan(e.target.value)} className="input">
              {KECAMATAN.Depok.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </section>
        </div>
      </Screen>
    );
  }

  // ——— 5. Kartu klasifikasi ———
  const container = CONTAINERS[cls.container];
  const displayName = reading.values.name.trim() || matched.name;
  const displayActive = reading.values.active.trim() || matched.active;
  const displayExpiry = reading.values.expiry.trim() || '—';

  return (
    <Screen
      header={header}
      footer={
        <Button block variant="gradient" onClick={() => save()}>
          Simpan
        </Button>
      }
    >
      {stepper}
      <div className="space-y-4 px-5 pb-6 pt-4">
        <section className="card overflow-hidden">
          <div className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-label text-ink-2">Kartu klasifikasi</p>
                <p className="text-h2 text-deep">{displayName}</p>
                <p className="text-small text-ink-2">
                  {displayActive} · {reading.values.strength || matched.strength}
                </p>
              </div>
              <RiskBadge risk={cls.risk} size="md" />
            </div>
            <div className="rounded-input bg-surface p-3 text-small">
              <p className="text-ink-2">Golongan ATC</p>
              <p className="font-medium text-ink">
                <span className="font-mono">{matched.atc}</span> · {cls.atcLabel} ({matched.group})
              </p>
              <p className="mt-1 text-ink-2">
                Aturan: prefiks <span className="font-mono font-semibold text-ink">{cls.matchedPrefix ?? '—'}</span> →{' '}
                {cls.category} → Risiko {cls.risk}
              </p>
            </div>
          </div>

          <div className="border-t border-line p-4">
            <p className="mb-2 text-label text-ink-2">Instruksi wadah</p>
            <div className={cx('flex items-center gap-3 rounded-input p-3', cls.risk === 'Tinggi' ? 'bg-deep text-white' : 'bg-mid text-white')}>
              <span className="glass grid h-11 w-11 shrink-0 place-items-center rounded-full">
                <Package size={22} />
              </span>
              <p className="text-body font-semibold">{container.full}</p>
            </div>
          </div>

          <div className="space-y-2 border-t border-line p-4">
            <p className="text-label text-ink-2">Instruksi kemasan ({reading.packaging.kind})</p>
            <div className="rounded-input border border-line bg-surface p-3 text-small">
              <p className="font-semibold text-deep">
                {packInfo.layer} · {packInfo.material}
              </p>
              <p className="mt-1 text-ink-2">{packInfo.sortingAdvice}</p>
            </div>
            <div className="flex items-center gap-3 rounded-input bg-tint p-3">
              <Recycle size={20} className="shrink-0 text-mid" />
              <p className="text-small font-medium text-ink">Pisahkan dus & brosur → Wadah Daur Ulang</p>
            </div>
            <div className="flex items-center gap-3 rounded-input bg-tint p-3">
              <Package size={20} className="shrink-0 text-mid" />
              <p className="text-small font-medium text-ink">Blister/botol berisi obat tetap ikut wadah B3</p>
            </div>
          </div>

          <div className="space-y-2 border-t border-line p-4">
            {largeLeftover && (
              <div className="flex gap-2 rounded-input bg-warn-bg p-3 text-small text-ink">
                <TriangleAlert size={18} className="mt-0.5 shrink-0 text-warn" />
                <span>
                  <b className="font-semibold">Sisa besar ({pct}%): indikasi terapi tidak dituntaskan.</b>
                </span>
              </div>
            )}
            <p className="text-small font-medium text-ink">Interpretasi sisa adalah indikasi, bukan diagnosis.</p>
            <p className="text-small text-ink-2">{RULES_NOTE}</p>
          </div>
        </section>

        <section className="card divide-y divide-line">
          {[
            ['Jenis kemasan', reading.packaging.kind],
            ['Sisa / diterima', `${left} / ${received ?? '—'} ${matched.unit}${pct !== null ? ` (${pct}%)` : ''}`],
            ['Alasan', reason ?? '—'],
            ['Kedaluwarsa', `${displayExpiry}${displayExpiry !== '—' ? ` · ${expired ? 'sudah lewat' : 'belum lewat'}` : ''}`],
            ['Kecamatan', kecamatan],
            ['QR SISA', qrCode ?? 'Tidak ada'],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 px-4 py-2.5 text-small">
              <span className="text-ink-2">{k}</span>
              <span className="text-right font-medium text-ink">{v}</span>
            </div>
          ))}
        </section>

        <Button variant="secondary" block icon={<Gift size={18} />} onClick={() => save('qrpoin')}>
          Simpan & tampilkan QR +15 Poin Warga
        </Button>

        {reason === 'Efek samping' && (
          <Button variant="secondary" block icon={<FileText size={18} />} onClick={() => save('meso')}>
            Simpan & buat draf laporan efek samping (MESO)
          </Button>
        )}
      </div>
    </Screen>
  );
}
