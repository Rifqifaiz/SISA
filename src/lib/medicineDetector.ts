import { classifyByAtc } from '../data/atcRules';
import { INDONESIAN_MEDICINES, type MedicineDictEntry } from '../data/indonesianMedicines';
import { REAL_MEDICINE_IMAGES, type RealMedicineImageEntry } from '../data/medicineImages';
import type { Compartment, RiskLevel } from '../types';

export type DetectionMethod =
  | 'vision-ai'
  | 'visual-match'
  | 'ocr-lokal'
  | 'foto-contoh'
  | 'pencarian-manual'
  | 'kemasan-sekunder';

const VISION_KEY_STORAGE = 'sisa-gemini-vision-key';

export function getSavedVisionApiKey(): string {
  try {
    return (localStorage.getItem(VISION_KEY_STORAGE) ?? '').trim();
  } catch {
    return '';
  }
}

export function setSavedVisionApiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) localStorage.setItem(VISION_KEY_STORAGE, trimmed);
    else localStorage.removeItem(VISION_KEY_STORAGE);
  } catch {
    /* abaikan error penyimpanan */
  }
}

export type PackagingFormLabel =
  | 'Strip / Kemasan Primer'
  | 'Dus Karton + Kemasan Primer'
  | 'Dus Karton / Brosur Saja'
  | 'Botol Sirup / Cairan'
  | 'Tube Krim / Salep'
  | 'Sachet / Kemasan Foil';

const VALID_PACKAGING_FORMS: PackagingFormLabel[] = [
  'Strip / Kemasan Primer',
  'Dus Karton + Kemasan Primer',
  'Dus Karton / Brosur Saja',
  'Botol Sirup / Cairan',
  'Tube Krim / Salep',
  'Sachet / Kemasan Foil',
];

export interface MedicineSearchHit {
  entry: MedicineDictEntry;
  tradeName: string;
  atcCode: string;
  group: string;
  compartment: Compartment;
  risk: RiskLevel;
  sampleImageUrl?: string;
}

export interface WargaDetectionResult {
  recognized: boolean;
  confidence: 'tinggi' | 'sedang' | 'periksa';
  method: DetectionMethod;
  drugName: string;
  activeIngredient: string;
  strength: string;
  dosageForm: string;
  atcCode: string;
  atcGroup: string;
  risk: RiskLevel;
  compartment: Compartment;
  packagingForm: PackagingFormLabel;
  disposalSteps: string[];
  previewDataUrl: string;
  candidates: MedicineSearchHit[];
  ocrExcerpt?: string;
  visionFallbackNote?: string;
}

const GENERIC_SALT_WORDS = new Set([
  'trihydrate',
  'besilate',
  'hydrochloride',
  'sodium',
  'potassium',
  'tablet',
  'kapsul',
  'kaplet',
  'sirup',
]);

function titleCaseBrand(s: string): string {
  return s
    .split(/\s+/)
    .map((w) => {
      if (/^(ctm|obh|fg|cdr|omz|kb)$/i.test(w)) return w.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    })
    .join(' ');
}

function findSampleImageForDictId(dictId: string): string | undefined {
  return REAL_MEDICINE_IMAGES.find((img) => img.dictId === dictId)?.url;
}

function buildDisposalSteps(compartment: Compartment, packagingForm: PackagingFormLabel): string[] {
  if (compartment === 'C') {
    return [
      'Pastikan dus karton dan brosur sudah benar-benar kosong tanpa sisa obat di dalamnya.',
      'Masukkan langsung ke lubang Kompartemen C (Hijau) untuk diteruskan ke pendaur ulang kertas.',
      'Coret data nama pribadi pada kotak bila ada sebelum dibuang.',
    ];
  }

  const primaryStep =
    compartment === 'A'
      ? 'Masukkan sisa obat beserta strip/botol/tube tertutup rapat ke lubang Kompartemen A (Merah · Risiko Tinggi).'
      : 'Masukkan sisa obat beserta strip/botol/tube tertutup rapat ke lubang Kompartemen B (Teal · Obat Lain).';

  const formHint =
    packagingForm === 'Botol Sirup / Cairan'
      ? 'Jangan tuang sisa sirup atau cairan obat ke wastafel/saluran air; biarkan tutup botol rapat.'
      : packagingForm === 'Tube Krim / Salep'
        ? 'Pastikan tutup tube rapat agar sisa krim/salep tidak tercecer saat diangkut pengelola B3.'
        : 'Tidak perlu mengeluarkan tablet atau kapsul satu per satu dari strip kemasannya.';

  return [
    primaryStep,
    'Lepaskan dus karton luar dan brosur kertas, lalu masukkan ke lubang Kompartemen C (Hijau).',
    formHint,
  ];
}

function inferPackagingFormFromEntry(entry: MedicineDictEntry, rawText = ''): PackagingFormLabel {
  const combined = `${entry.defaultForm} ${entry.unit} ${rawText}`.toLowerCase();
  if (/sirup|suspensi|cair|tetes|drop|botol/.test(combined)) return 'Botol Sirup / Cairan';
  if (/krim|salep|gel|tube/.test(combined)) return 'Tube Krim / Salep';
  if (/sachet|saset|serbuk/.test(combined)) return 'Sachet / Kemasan Foil';
  if (/dus|box|kotak/.test(combined)) return 'Dus Karton + Kemasan Primer';
  return 'Strip / Kemasan Primer';
}

/** Bentuk hasil deteksi lengkap dari satu entri kamus obat Indonesia berdasarkan tabel ATC. */
export function buildDetectionFromEntry(
  entry: MedicineDictEntry,
  opts?: {
    tradeName?: string;
    strength?: string;
    dosageForm?: string;
    previewDataUrl?: string;
    method?: DetectionMethod;
    confidence?: 'tinggi' | 'sedang' | 'periksa';
    packagingForm?: PackagingFormLabel;
    candidates?: MedicineSearchHit[];
    ocrExcerpt?: string;
  },
): WargaDetectionResult {
  const { risk, compartment } = classifyByAtc(entry.atc);
  const packagingForm = opts?.packagingForm ?? inferPackagingFormFromEntry(entry);
  const previewDataUrl = opts?.previewDataUrl || findSampleImageForDictId(entry.id) || './medicines/amoxsan.webp';

  return {
    recognized: true,
    confidence: opts?.confidence ?? 'tinggi',
    method: opts?.method ?? 'pencarian-manual',
    drugName: opts?.tradeName || entry.defaultName,
    activeIngredient: entry.active,
    strength: opts?.strength || entry.defaultStrength,
    dosageForm: opts?.dosageForm || entry.defaultForm,
    atcCode: entry.atc,
    atcGroup: entry.group,
    risk,
    compartment,
    packagingForm,
    disposalSteps: buildDisposalSteps(compartment, packagingForm),
    previewDataUrl,
    candidates: opts?.candidates ?? [],
    ocrExcerpt: opts?.ocrExcerpt,
  };
}

/** Hasil deteksi khusus kemasan sekunder kosong (dus karton / brosur) -> Kompartemen C. */
export function buildSecondaryPackagingResult(previewDataUrl?: string): WargaDetectionResult {
  return {
    recognized: true,
    confidence: 'tinggi',
    method: 'kemasan-sekunder',
    drugName: 'Dus Karton & Brosur Obat',
    activeIngredient: 'Kemasan sekunder kertas tanpa sisa obat',
    strength: 'Non-B3',
    dosageForm: 'Karton / Kertas',
    atcCode: 'NON-ATC',
    atcGroup: 'Kemasan sekunder non-B3',
    risk: 'Non-B3',
    compartment: 'C',
    packagingForm: 'Dus Karton / Brosur Saja',
    disposalSteps: buildDisposalSteps('C', 'Dus Karton / Brosur Saja'),
    previewDataUrl: previewDataUrl || './medicines/sanmol.jpg',
    candidates: [],
  };
}

/** Pencarian cepat katalog 220+ obat Indonesia (merek, zat aktif, kode ATC, golongan). */
export function searchMedicinesForWarga(query: string, limit = 6): MedicineSearchHit[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const scored: Array<{ score: number; hit: MedicineSearchHit }> = [];

  for (const entry of INDONESIAN_MEDICINES) {
    let bestScore = 0;
    let bestName = entry.defaultName;

    if (entry.atc.toLowerCase().includes(q)) {
      bestScore = 95;
    }
    if (entry.active.toLowerCase().includes(q)) {
      const sc = entry.active.toLowerCase().startsWith(q) ? 102 : 88;
      if (sc > bestScore) {
        bestScore = sc;
        bestName = entry.defaultName;
      }
    }
    if (entry.defaultName.toLowerCase().includes(q)) {
      const sc = entry.defaultName.toLowerCase().startsWith(q) ? 104 : 90;
      if (sc > bestScore) {
        bestScore = sc;
        bestName = entry.defaultName;
      }
    }

    for (const alias of entry.aliases) {
      if (alias.includes(q)) {
        const sc = alias === q ? 112 : alias.startsWith(q) ? 98 : 82;
        if (sc > bestScore) {
          bestScore = sc;
          bestName = `${titleCaseBrand(alias)}${entry.defaultStrength ? ` ${entry.defaultStrength}` : ''}`;
        }
      }
    }

    if (bestScore > 0) {
      const { risk, compartment } = classifyByAtc(entry.atc);
      scored.push({
        score: bestScore,
        hit: {
          entry,
          tradeName: bestName,
          atcCode: entry.atc,
          group: entry.group,
          compartment,
          risk,
          sampleImageUrl: findSampleImageForDictId(entry.id),
        },
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.hit);
}

// ==================== PENCOCOKAN TEKS OCR & KAMUS OBAT ====================

function extractCleanAlphaTokens(rawText: string): string[] {
  const separated = rawText
    .replace(/([A-Za-z]{3,})(\d{2,4})\b/g, '$1 $2')
    .replace(/\b(\d{2,4})([A-Za-z]{3,})/g, '$1 $2');

  const rawWords = separated.split(/[^A-Za-z0-9]+/).filter((w) => w.length >= 3);
  const out: string[] = [];

  for (const w of rawWords) {
    if (/^\d+$/.test(w)) continue;
    const letterCount = (w.match(/[A-Za-z]/g) ?? []).length;
    if (letterCount < 3) continue;

    const cleaned = w
      .toLowerCase()
      .replace(/0/g, 'o')
      .replace(/1/g, 'i')
      .replace(/5/g, 's')
      .replace(/8/g, 'b')
      .replace(/[^a-z]/g, '');

    if (cleaned.length >= 3) out.push(cleaned);
  }
  return out;
}

function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 3) return 99;
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = temp;
    }
  }
  return dp[b.length];
}

function trigramSimilarity(a: string, b: string): number {
  if (a.length < 3 || b.length < 3) return 0;
  const setA = new Set<string>();
  for (let i = 0; i <= a.length - 3; i++) setA.add(a.slice(i, i + 3));
  const setB = new Set<string>();
  for (let i = 0; i <= b.length - 3; i++) setB.add(b.slice(i, i + 3));
  let inter = 0;
  for (const g of setA) if (setB.has(g)) inter++;
  return (2 * inter) / (setA.size + setB.size);
}

interface RankedMatch {
  entry: MedicineDictEntry;
  matchedAlias: string;
  score: number;
  exact: boolean;
}

function rankMedicinesInText(rawText: string): RankedMatch[] {
  if (!rawText.trim()) return [];
  const lower = rawText.toLowerCase();
  const tokens = extractCleanAlphaTokens(rawText);
  const joinedClean = tokens.join(' ');
  const bestByEntry = new Map<string, RankedMatch>();

  const recordHit = (entry: MedicineDictEntry, alias: string, score: number, exact: boolean) => {
    const prev = bestByEntry.get(entry.id);
    if (!prev || score > prev.score || (score === prev.score && alias.length > prev.matchedAlias.length)) {
      bestByEntry.set(entry.id, { entry, matchedAlias: alias, score, exact });
    }
  };

  for (const entry of INDONESIAN_MEDICINES) {
    for (const alias of entry.aliases) {
      const cleanAlias = alias.toLowerCase().replace(/[^a-z\s]/g, '').trim();
      const compactAlias = cleanAlias.replace(/\s+/g, '');
      if (compactAlias.length < 3) continue;

      const isSaltOnly = GENERIC_SALT_WORDS.has(compactAlias);

      if (compactAlias.length <= 4) {
        const wb = new RegExp(`\\b${compactAlias}\\b`, 'i');
        if (wb.test(lower) || tokens.includes(compactAlias)) {
          recordHit(entry, alias, 0.94, true);
          continue;
        }
      } else if (lower.includes(alias.toLowerCase()) || joinedClean.includes(cleanAlias)) {
        const sc = isSaltOnly ? 0.72 : Math.min(0.99, 0.88 + compactAlias.length * 0.008);
        recordHit(entry, alias, sc, !isSaltOnly);
        continue;
      }

      if (compactAlias.length < 5 || isSaltOnly) continue;

      for (const tok of tokens) {
        if (tok.length < 5) continue;

        const maxDist = compactAlias.length >= 9 ? 2 : 1;
        const dist = editDistance(tok, compactAlias);
        if (dist <= maxDist) {
          recordHit(entry, alias, 0.86 - dist * 0.06, dist === 0);
          continue;
        }

        if (tok.length >= 6 && compactAlias.length >= 8) {
          if (compactAlias.includes(tok)) {
            const coverage = tok.length / compactAlias.length;
            if (coverage >= 0.58) {
              recordHit(entry, alias, 0.74 + coverage * 0.12, false);
              continue;
            }
          }
          if (tok.length >= 7 && tok.length < compactAlias.length) {
            for (let start = 0; start <= compactAlias.length - tok.length; start++) {
              const sub = compactAlias.slice(start, start + tok.length);
              if (editDistance(tok, sub) <= 1) {
                recordHit(entry, alias, 0.73, false);
                break;
              }
            }
          }
        }

        if (tok.length >= 7 && compactAlias.length >= 7) {
          const tri = trigramSimilarity(tok, compactAlias);
          if (tri >= 0.58) {
            recordHit(entry, alias, 0.65 + tri * 0.2, false);
          }
        }
      }
    }
  }

  return [...bestByEntry.values()].sort((a, b) => b.score - a.score);
}

function extractStrength(text: string): string | null {
  const norm = text.replace(/(\d)[Oo]([Oo]?)\s*(mg|ml|mcg|g\b|%)/gi, (_, d, o2, u) => `${d}0${o2 ? '0' : ''} ${u}`);
  const ratio = norm.match(/\b(\d+(?:[.,]\d+)?\s*(?:mg|mcg|g)\s*\/\s*\d+\s*ml)\b/i);
  if (ratio) return ratio[1].replace(/\s+/g, ' ').replace('.', ',');

  const matches = [...norm.matchAll(/\b(\d{1,4}(?:[.,]\d{1,2})?)\s*(mg|mcg|ml|g\b|gr\b|gram\b|iu|%)/gi)];
  if (matches.length > 0) {
    const mgHit = matches.find((m) => /^(mg|mcg|g|gr|gram|iu|%)$/i.test(m[2])) ?? matches[0];
    const unitNorm = /^(gr|gram)$/i.test(mgHit[2]) ? 'g' : mgHit[2].toLowerCase();
    return `${mgHit[1].replace('.', ',')}${unitNorm === '%' ? '%' : ` ${unitNorm}`}`;
  }
  return null;
}

function extractForm(text: string): string | null {
  if (/\bkapsul|capsule\b/i.test(text)) return 'Kapsul';
  if (/\bkaplet|caplet\b/i.test(text)) return 'Kaplet';
  if (/\btablet\b/i.test(text)) return 'Tablet';
  if (/\bsuspensi|suspension\b/i.test(text)) return 'Suspensi';
  if (/\bsirup|syrup|eliksir\b/i.test(text)) return 'Sirup';
  if (/\bkrim|cream\b/i.test(text)) return 'Krim';
  if (/\bsalep|ointment\b/i.test(text)) return 'Salep';
  if (/\bgel\b/i.test(text)) return 'Gel';
  if (/\btetes|drop\b/i.test(text)) return 'Tetes';
  if (/\bserbuk|sachet|saset\b/i.test(text)) return 'Serbuk';
  return null;
}

// ==================== SIDIK VISUAL 64-BIT dHash + RGB ====================

function countBitsHex64(hex: string): number {
  let ones = 0;
  for (let i = 0; i < hex.length; i++) {
    let n = parseInt(hex[i], 16) || 0;
    while (n) {
      ones += n & 1;
      n >>= 1;
    }
  }
  return ones;
}

function hammingHex64(a: string, b: string): number {
  if (a.length !== 16 || b.length !== 16) return 64;
  let dist = 0;
  for (let i = 0; i < 16; i++) {
    let x = (parseInt(a[i], 16) || 0) ^ (parseInt(b[i], 16) || 0);
    while (x) {
      dist += x & 1;
      x >>= 1;
    }
  }
  return dist;
}

function computeCanvasDHash(
  source: HTMLCanvasElement,
  cropMarginRatio = 0,
): { dhash: string; rgb: [number, number, number] } {
  const c = document.createElement('canvas');
  c.width = 9;
  c.height = 8;
  const ctx = c.getContext('2d');
  if (!ctx) return { dhash: '0000000000000000', rgb: [128, 128, 128] };
  const mx = Math.round(source.width * cropMarginRatio);
  const my = Math.round(source.height * cropMarginRatio);
  const sw = Math.max(1, source.width - mx * 2);
  const sh = Math.max(1, source.height - my * 2);
  ctx.drawImage(source, mx, my, sw, sh, 0, 0, 9, 8);
  const data = ctx.getImageData(0, 0, 9, 8).data;

  let bits = '';
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;

  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const i1 = (y * 9 + x) * 4;
      const i2 = (y * 9 + x + 1) * 4;
      const l1 = 0.299 * data[i1] + 0.587 * data[i1 + 1] + 0.114 * data[i1 + 2];
      const l2 = 0.299 * data[i2] + 0.587 * data[i2 + 1] + 0.114 * data[i2 + 2];
      bits += l1 > l2 ? '1' : '0';
      rSum += data[i1];
      gSum += data[i1 + 1];
      bSum += data[i1 + 2];
      count++;
    }
  }

  let hex = '';
  for (let i = 0; i < 64; i += 4) {
    hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  }
  return {
    dhash: hex,
    rgb: [Math.round(rSum / count), Math.round(gSum / count), Math.round(bSum / count)],
  };
}

function matchRealPackagingVisual(
  rawColorCanvas: HTMLCanvasElement,
): { imgEntry: RealMedicineImageEntry; dictEntry: MedicineDictEntry; distance: number } | null {
  const fullSig = computeCanvasDHash(rawColorCanvas, 0);
  const cropSig = computeCanvasDHash(rawColorCanvas, 0.1);

  let best: { imgEntry: RealMedicineImageEntry; distance: number; colorDiff: number } | null = null;

  for (const ref of REAL_MEDICINE_IMAGES) {
    const entropyBits = countBitsHex64(ref.dhash);
    if (entropyBits < 12 || entropyBits > 52) continue;

    const dFull = hammingHex64(fullSig.dhash, ref.dhash);
    const dCrop = hammingHex64(cropSig.dhash, ref.dhash);
    const dist = Math.min(dFull, dCrop);
    const activeRgb = dFull <= dCrop ? fullSig.rgb : cropSig.rgb;
    const cDiff = Math.hypot(
      activeRgb[0] - ref.rgb[0],
      activeRgb[1] - ref.rgb[1],
      activeRgb[2] - ref.rgb[2],
    );

    if (dist <= 11 && cDiff < 70) {
      if (!best || dist < best.distance || (dist === best.distance && cDiff < best.colorDiff)) {
        best = { imgEntry: ref, distance: dist, colorDiff: cDiff };
      }
    }
  }

  if (!best) return null;
  const dictEntry = INDONESIAN_MEDICINES.find((m) => m.id === best.imgEntry.dictId);
  if (!dictEntry) return null;
  return { imgEntry: best.imgEntry, dictEntry, distance: best.distance };
}

// ==================== MULTI-PASS LOCAL OCR (TESSERACT.JS) ====================

function prepareOcrVariantCanvas(
  src: HTMLCanvasElement,
  opts: { rotateDeg?: 0 | 90; invertBanner?: boolean; centerCrop?: boolean },
): HTMLCanvasElement {
  const cropMargin = opts.centerCrop ? 0.08 : 0;
  const sx = Math.round(src.width * cropMargin);
  const sy = Math.round(src.height * cropMargin);
  const sw = Math.max(1, src.width - sx * 2);
  const sh = Math.max(1, src.height - sy * 2);

  const maxDim = 1050;
  const scale = Math.max(sw, sh) > maxDim ? maxDim / Math.max(sw, sh) : Math.max(sw, sh) < 500 ? 1.55 : 1;
  const dw = Math.max(1, Math.round(sw * scale));
  const dh = Math.max(1, Math.round(sh * scale));

  const rot = opts.rotateDeg ?? 0;
  const out = document.createElement('canvas');
  out.width = rot === 90 ? dh : dw;
  out.height = rot === 90 ? dw : dh;

  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return out;

  ctx.save();
  if (rot === 90) {
    ctx.translate(out.width, 0);
    ctx.rotate(Math.PI / 2);
  }
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, dw, dh);
  ctx.restore();

  const imgData = ctx.getImageData(0, 0, out.width, out.height);
  const d = imgData.data;
  const w = out.width;
  const h = out.height;
  const gray = new Float32Array(w * h);

  const hist = new Uint32Array(256);
  let validSamples = 0;

  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    let l = opts.invertBanner ? 255 - lum : Math.min(lum, 0.5 * Math.min(r, g, b) + 0.5 * lum);
    l = Math.max(0, Math.min(255, l));
    gray[p] = l;
    if ((p & 3) === 0 && l > 10 && l < 248) {
      hist[Math.round(l)]++;
      validSamples++;
    }
  }

  let pLow = 20;
  let pHigh = 235;
  if (validSamples > 100) {
    let acc = 0;
    const lowTarget = validSamples * 0.04;
    const highTarget = validSamples * 0.96;
    for (let v = 0; v < 256; v++) {
      acc += hist[v];
      if (acc >= lowTarget) {
        pLow = v;
        break;
      }
    }
    acc = 0;
    for (let v = 0; v < 256; v++) {
      acc += hist[v];
      if (acc >= highTarget) {
        pHigh = v;
        break;
      }
    }
  }
  const span = Math.max(45, pHigh - pLow);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const center = gray[p];
      let sharp = center;
      if (x > 0 && x < w - 1 && y > 0 && y < h - 1) {
        const blur = (gray[p - 1] + gray[p + 1] + gray[p - w] + gray[p + w]) * 0.25;
        sharp = center + (center - blur) * 0.7;
      }
      const norm = Math.max(0, Math.min(255, ((sharp - pLow) / span) * 255));
      const idx = p * 4;
      const v = Math.round(norm);
      d[idx] = v;
      d[idx + 1] = v;
      d[idx + 2] = v;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}

let workerPromise: Promise<import('tesseract.js').Worker> | null = null;
let latestProgressCb: ((msg: string) => void) | null = null;

async function getOcrWorker(onProgress?: (msg: string) => void): Promise<import('tesseract.js').Worker> {
  latestProgressCb = onProgress ?? null;
  if (!workerPromise) {
    workerPromise = (async () => {
      const Tesseract = await import('tesseract.js');
      const w = await Tesseract.createWorker('eng', 1, {
        logger: (m) => {
          if (!latestProgressCb) return;
          if (m.status === 'recognizing text') {
            latestProgressCb('Membaca teks merek & zat aktif pada kemasan…');
          } else if (m.status.includes('loading') || m.status.includes('initializing')) {
            latestProgressCb('Menyiapkan pembaca optik (AI OCR) di peramban…');
          }
        },
      });
      await w.setParameters({
        tessedit_pageseg_mode: '11' as unknown as import('tesseract.js').PSM,
      });
      return w;
    })().catch((err) => {
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
}

async function runMultiPassOcr(rawColorCanvas: HTMLCanvasElement, onProgress?: (msg: string) => void): Promise<string> {
  const timeoutMs = 20000;
  const ocrJob = (async () => {
    const worker = await getOcrWorker(onProgress);
    const collected: string[] = [];

    onProgress?.('Membaca teks utama pada kemasan…');
    const c0 = prepareOcrVariantCanvas(rawColorCanvas, { rotateDeg: 0, centerCrop: false });
    const r0 = await worker.recognize(c0);
    if (r0.data.text?.trim()) collected.push(r0.data.text.trim());

    let hits = rankMedicinesInText(collected.join('\n'));
    if (!hits[0] || hits[0].score < 0.84) {
      onProgress?.('Membaca logo merek berwarna…');
      const cInv = prepareOcrVariantCanvas(rawColorCanvas, { rotateDeg: 0, invertBanner: true, centerCrop: true });
      const rInv = await worker.recognize(cInv);
      if (rInv.data.text?.trim()) collected.push(rInv.data.text.trim());
      hits = rankMedicinesInText(collected.join('\n'));
    }

    if (!hits[0] || hits[0].score < 0.78) {
      onProgress?.('Memeriksa teks kemasan arah vertikal…');
      const c90 = prepareOcrVariantCanvas(rawColorCanvas, { rotateDeg: 90, centerCrop: true });
      const r90 = await worker.recognize(c90);
      if (r90.data.text?.trim()) collected.push(r90.data.text.trim());
    }

    return collected.join('\n');
  })();

  const timeoutJob = new Promise<string>((resolve) => {
    window.setTimeout(() => resolve(''), timeoutMs);
  });

  try {
    return await Promise.race([ocrJob, timeoutJob]);
  } catch {
    return '';
  }
}

function loadImageElement(blobOrUrl: Blob | string): Promise<{ img: HTMLImageElement; revoke?: () => void }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const url = typeof blobOrUrl === 'string' ? blobOrUrl : URL.createObjectURL(blobOrUrl);
    const revoke = typeof blobOrUrl === 'string' ? undefined : () => URL.revokeObjectURL(url);
    img.onload = () => resolve({ img, revoke });
    img.onerror = () => {
      revoke?.();
      reject(new Error('Gagal memuat gambar kemasan.'));
    };
    img.src = url;
  });
}

function canvasToCompactPreview(source: HTMLCanvasElement): string {
  const maxSide = 480;
  const scale = Math.min(1, maxSide / Math.max(source.width, source.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(source.width * scale));
  c.height = Math.max(1, Math.round(source.height * scale));
  c.getContext('2d')?.drawImage(source, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.74);
}

// ==================== MULTIMODAL AI VISION (GEMINI 2.5 FLASH, OPSIONAL) ====================

interface GeminiVisionResponse {
  recognized?: boolean;
  isSecondaryOnly?: boolean;
  tradeName?: string;
  activeIngredient?: string;
  strength?: string;
  dosageForm?: string;
  atcCode?: string;
  atcGroup?: string;
  packagingForm?: PackagingFormLabel;
}

async function analyzeWithGeminiVision(
  canvas: HTMLCanvasElement,
  apiKey: string,
  previewDataUrl: string,
  onProgress?: (msg: string) => void,
): Promise<{ result: WargaDetectionResult | null; errorNote?: string }> {
  onProgress?.('Menganalisis foto kemasan dengan AI Vision (Gemini)…');

  const maxDim = 1024;
  const scale = Math.max(canvas.width, canvas.height) > maxDim ? maxDim / Math.max(canvas.width, canvas.height) : 1;
  const sendCanvas = document.createElement('canvas');
  sendCanvas.width = Math.max(1, Math.round(canvas.width * scale));
  sendCanvas.height = Math.max(1, Math.round(canvas.height * scale));
  sendCanvas.getContext('2d')?.drawImage(canvas, 0, 0, sendCanvas.width, sendCanvas.height);

  const dataUrl = sendCanvas.toDataURL('image/jpeg', 0.86);
  const base64Data = dataUrl.split(',')[1];
  if (!base64Data) return { result: null };

  const prompt = `Anda adalah asisten farmasi Indonesia untuk membantu warga memilah obat sisa ke 3 kompartemen dropbox SISA.
Analisis foto kemasan obat berikut (bisa berupa strip/foil mengilap, dus obat, botol sirup/tetes, tube krim/salep, sachet, atau dus/brosur kertas kosong; teks mungkin miring, silau, atau sebagian terpotong).
Kenali merek dagang Indonesia (mis. Amoxsan, Ciprofloxacin, Microgynon, Dexamethasone, Sanmol, Panadol, Bodrex, Promag, Mixagrip, Mefinal, Cataflam, Amlodipine, Metformin, Vitacimin, OBH Combi, Tolak Angin, dll.) atau nama generiknya, lalu petakan zat aktifnya dalam Bahasa Indonesia beserta kode ATC WHO yang tepat.
Kembalikan HANYA objek JSON valid dengan skema berikut:
{
  "recognized": boolean,
  "isSecondaryOnly": boolean (true HANYA jika foto jelas memperlihatkan dus karton luar atau brosur kertas kosong tanpa sisa obat di dalamnya),
  "tradeName": "nama dagang/produk pada kemasan, atau string kosong jika tidak terlihat",
  "activeIngredient": "nama zat aktif utama dalam Bahasa Indonesia (mis. Amoksisilin, Parasetamol, Siprofloksasin, Levonorgestrel + Etinilestradiol)",
  "strength": "kekuatan dosis mis. 500 mg, 5 mg, 60 ml, 0,1% (kosongkan jika tidak terlihat)",
  "dosageForm": "Tablet | Kaplet | Kapsul | Sirup | Suspensi | Krim | Salep | Gel | Serbuk | Tetes | Karton / Kertas",
  "atcCode": "kode ATC WHO mis. J01CA04, J01MA02, G03AA07, H02AB02, L01BA01, N02BE01, M01AE01, atau NON-ATC bila hanya dus/brosur kosong",
  "atcGroup": "golongan farmakologi singkat mis. Antibiotik · Penisilin, Hormon kontrasepsi, Analgesik-antipiretik",
  "packagingForm": "pilih TEPAT SATU: Strip / Kemasan Primer | Dus Karton + Kemasan Primer | Dus Karton / Brosur Saja | Botol Sirup / Cairan | Tube Krim / Salep | Sachet / Kemasan Foil"
}`;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 16000);

  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }, { inlineData: { mimeType: 'image/jpeg', data: base64Data } }],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        }),
      },
    );

    if (!resp.ok) {
      const reason =
        resp.status === 400 || resp.status === 401 || resp.status === 403
          ? 'API Key AI Vision tidak valid atau belum aktif — beralih ke OCR lokal.'
          : resp.status === 429
            ? 'Kuota AI Vision sementara penuh — beralih ke OCR lokal.'
            : 'AI Vision sedang tidak terjangkau — beralih ke OCR lokal.';
      return { result: null, errorNote: reason };
    }

    const json = (await resp.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return { result: null, errorNote: 'Respons AI Vision kosong — beralih ke OCR lokal.' };

    const parsed = JSON.parse(rawText) as GeminiVisionResponse;

    if (parsed.isSecondaryOnly) {
      return {
        result: {
          ...buildSecondaryPackagingResult(previewDataUrl),
          method: 'vision-ai',
        },
      };
    }

    // Silang-cocokkan dengan kamus obat Indonesia agar kode ATC konsisten, lalu klasifikasi lewat tabel ATC
    const dictHits = rankMedicinesInText(`${parsed.tradeName ?? ''} ${parsed.activeIngredient ?? ''}`);
    const topDict = dictHits[0] && dictHits[0].score >= 0.74 ? dictHits[0].entry : null;

    const candidates: MedicineSearchHit[] = dictHits.slice(0, 4).map((h) => {
      const { risk, compartment } = classifyByAtc(h.entry.atc);
      return {
        entry: h.entry,
        tradeName: h.entry.defaultName,
        atcCode: h.entry.atc,
        group: h.entry.group,
        compartment,
        risk,
        sampleImageUrl: findSampleImageForDictId(h.entry.id),
      };
    });

    const tradeName = parsed.tradeName?.trim() || topDict?.defaultName || '';
    const activeIngredient = parsed.activeIngredient?.trim() || topDict?.active || '';
    const strength = parsed.strength?.trim() || topDict?.defaultStrength || '—';
    const dosageForm = parsed.dosageForm?.trim() || topDict?.defaultForm || 'Tablet';
    const rawAtc = (topDict?.atc || parsed.atcCode?.trim().toUpperCase() || '').replace(/[^A-Z0-9-]/g, '');
    const atcCode = rawAtc || 'PERLU CEK';
    const atcGroup = parsed.atcGroup?.trim() || topDict?.group || 'Obat umum';
    const packagingForm: PackagingFormLabel =
      parsed.packagingForm && VALID_PACKAGING_FORMS.includes(parsed.packagingForm)
        ? parsed.packagingForm
        : topDict
          ? inferPackagingFormFromEntry(topDict)
          : 'Strip / Kemasan Primer';

    if (!parsed.recognized && !topDict && !tradeName && !activeIngredient) {
      return {
        result: {
          recognized: false,
          confidence: 'periksa',
          method: 'vision-ai',
          drugName: 'Kemasan belum terbaca penuh',
          activeIngredient: 'Arahkan foto lebih dekat atau pilih nama obat di bawah',
          strength: '—',
          dosageForm,
          atcCode: 'PERLU CEK',
          atcGroup: 'Konfirmasi manual disarankan',
          risk: 'Sedang',
          compartment: 'B',
          packagingForm,
          disposalSteps: [
            'Gunakan kolom pencarian nama obat di bawah untuk memastikan apakah obat masuk Kompartemen A (Antibiotik/Hormon/Sitotoksik) atau Kompartemen B (Obat Lain).',
            'Pisahkan dus karton luar & brosur kertas ke Kompartemen C (Hijau).',
          ],
          previewDataUrl,
          candidates,
        },
      };
    }

    // Penentuan kompartemen SELALU mengikuti tabel aturan kode ATC (classifyByAtc)
    const { risk, compartment } = classifyByAtc(atcCode === 'PERLU CEK' ? 'N02BE01' : atcCode);

    return {
      result: {
        recognized: true,
        confidence: parsed.recognized ? 'tinggi' : 'sedang',
        method: 'vision-ai',
        drugName: tradeName || activeIngredient,
        activeIngredient: activeIngredient || tradeName,
        strength,
        dosageForm,
        atcCode,
        atcGroup,
        risk,
        compartment,
        packagingForm,
        disposalSteps: buildDisposalSteps(compartment, packagingForm),
        previewDataUrl,
        candidates,
      },
    };
  } catch {
    return { result: null, errorNote: 'Koneksi AI Vision gagal atau timeout — beralih otomatis ke OCR lokal.' };
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Menganalisis foto kemasan obat langsung di peramban untuk Web Warga:
 * 1. Bila API key AI Vision aktif, gunakan Gemini 2.5 Flash Multimodal Vision (lebih tahan silau/buram)
 * 2. Sidik visual 64-bit dHash + RGB terhadap 87 foto referensi obat Indonesia
 * 3. Multi-pass OCR lokal (tesseract.js) dicocokkan ke kamus 220+ obat Indonesia
 * 4. Klasifikasi kompartemen A / B / C selalu ditentukan oleh tabel aturan kode ATC (classifyByAtc).
 */
export async function analyzeMedicinePhoto(
  source: Blob | HTMLCanvasElement,
  onProgress?: (msg: string) => void,
  fileNameHint = '',
): Promise<WargaDetectionResult> {
  onProgress?.('Memproses foto kemasan obat…');

  let rawColorCanvas: HTMLCanvasElement;
  if (source instanceof HTMLCanvasElement) {
    rawColorCanvas = source;
  } else {
    const { img, revoke } = await loadImageElement(source);
    try {
      const c = document.createElement('canvas');
      const maxDim = 1150;
      const scale = Math.max(img.width, img.height) > maxDim ? maxDim / Math.max(img.width, img.height) : 1;
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
      rawColorCanvas = c;
    } finally {
      revoke?.();
    }
  }

  const previewDataUrl = canvasToCompactPreview(rawColorCanvas);
  let visionFallbackNote: string | undefined;

  // 1. Jika user mengaktifkan AI Vision (Gemini API Key), coba analisis multimodal terlebih dahulu
  const visionKey = getSavedVisionApiKey();
  if (visionKey) {
    const visionOut = await analyzeWithGeminiVision(rawColorCanvas, visionKey, previewDataUrl, onProgress);
    if (visionOut.result) {
      return visionOut.result;
    }
    visionFallbackNote = visionOut.errorNote;
  }

  // 2. Cek sidik visual 87 kemasan obat asli terlebih dahulu (instan)
  const visualRef = matchRealPackagingVisual(rawColorCanvas);
  if (visualRef && visualRef.distance <= 5) {
    onProgress?.('Kemasan dikenali · Menentukan kompartemen sesuai tabel ATC…');
    return {
      ...buildDetectionFromEntry(visualRef.dictEntry, {
        tradeName: visualRef.imgEntry.tradeName,
        previewDataUrl,
        method: 'visual-match',
        confidence: 'tinggi',
      }),
      visionFallbackNote,
    };
  }

  // 3. Jalankan Multi-Pass OCR lokal di peramban
  const ocrText = await runMultiPassOcr(rawColorCanvas, onProgress);
  const cleanFileHint = /^img[_-]?\d+|^image|^photo|^dsc|^pxl|^whatsapp|^screenshot/i.test(fileNameHint)
    ? ''
    : fileNameHint.replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[_.-]+/g, ' ');
  const combinedText = [ocrText, cleanFileHint].filter(Boolean).join('\n');

  onProgress?.('Mencocokkan zat aktif dengan tabel aturan kode ATC…');

  const ranked = rankMedicinesInText(combinedText);
  if (visualRef) {
    const visualScore = visualRef.distance <= 7 ? 0.92 : 0.82;
    const existingIdx = ranked.findIndex((r) => r.entry.id === visualRef.dictEntry.id);
    if (existingIdx >= 0) {
      if (visualScore > ranked[existingIdx].score) {
        ranked[existingIdx] = {
          entry: visualRef.dictEntry,
          score: visualScore,
          matchedAlias: visualRef.imgEntry.tradeName,
          exact: visualRef.distance <= 7 || ranked[existingIdx].exact,
        };
      }
    } else {
      ranked.push({
        entry: visualRef.dictEntry,
        score: visualScore,
        matchedAlias: visualRef.imgEntry.tradeName,
        exact: visualRef.distance <= 7,
      });
    }
    ranked.sort((a, b) => b.score - a.score);
  }

  const topHit = ranked[0] ?? null;
  const detectedStrength = extractStrength(ocrText);
  const detectedForm = extractForm(ocrText);

  const candidates: MedicineSearchHit[] = ranked.slice(0, 4).map((r) => {
    const { risk, compartment } = classifyByAtc(r.entry.atc);
    return {
      entry: r.entry,
      tradeName: r.entry.defaultName,
      atcCode: r.entry.atc,
      group: r.entry.group,
      compartment,
      risk,
      sampleImageUrl: findSampleImageForDictId(r.entry.id),
    };
  });

  if (topHit && topHit.score >= 0.7) {
    const isSalt = GENERIC_SALT_WORDS.has(topHit.matchedAlias.toLowerCase());
    const baseName = isSalt ? topHit.entry.defaultName : titleCaseBrand(topHit.matchedAlias);
    const tradeName =
      detectedStrength && !baseName.toLowerCase().includes(detectedStrength.toLowerCase())
        ? `${baseName} ${detectedStrength}`
        : baseName;

    return {
      ...buildDetectionFromEntry(topHit.entry, {
        tradeName,
        strength: detectedStrength ?? topHit.entry.defaultStrength,
        dosageForm: detectedForm ?? topHit.entry.defaultForm,
        previewDataUrl,
        method: visualRef && visualRef.dictEntry.id === topHit.entry.id ? 'visual-match' : 'ocr-lokal',
        confidence: topHit.score >= 0.84 ? 'tinggi' : 'sedang',
        packagingForm: inferPackagingFormFromEntry(topHit.entry, ocrText),
        candidates,
        ocrExcerpt: ocrText.replace(/\s+/g, ' ').trim().slice(0, 110) || undefined,
      }),
      visionFallbackNote,
    };
  }

  // Fallback ramah jika foto buram / terlalu silau: arahkan pilih obat manual atau kompartemen B secara aman
  return {
    recognized: false,
    confidence: 'periksa',
    method: 'ocr-lokal',
    drugName: 'Kemasan belum terbaca penuh',
    activeIngredient: 'Silakan cari nama obat di bawah agar kode ATC & kompartemen tepat',
    strength: detectedStrength ?? '—',
    dosageForm: detectedForm ?? 'Tablet / Kapsul',
    atcCode: 'PERLU CEK',
    atcGroup: 'Konfirmasi manual disarankan',
    risk: 'Sedang',
    compartment: 'B',
    packagingForm: 'Strip / Kemasan Primer',
    disposalSteps: [
      'Gunakan kolom pencarian nama obat di bawah untuk memastikan apakah obat termasuk Antibiotik/Hormon (Kompartemen A) atau Obat Lain (Kompartemen B).',
      'Bila ragu dan pada kemasan tertera tulisan "Harus dengan resep dokter" + antibiotik/hormon, masukkan ke Kompartemen A (Merah).',
      'Pisahkan dus karton luar & brosur kertas ke Kompartemen C (Hijau).',
    ],
    previewDataUrl,
    candidates,
    ocrExcerpt: ocrText.replace(/\s+/g, ' ').trim().slice(0, 110) || undefined,
    visionFallbackNote,
  };
}
