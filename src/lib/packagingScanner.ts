import jsQR from 'jsqr';
import type { Confidence } from '../components/ConfidenceField';
import { INDONESIAN_MEDICINES, type MedicineDictEntry } from '../data/indonesianMedicines';
import { REAL_MEDICINE_IMAGES, type RealMedicineImageEntry } from '../data/medicineImages';
import { PRODUCTS, productById, type AiFieldKey, type Product, type SamplePhoto } from '../data/products';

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
    /* ignore storage error */
  }
}

export type PackagingKind =
  | 'Blister / Strip Aluminium–PVC'
  | 'Dus Karton (Kemasan Sekunder)'
  | 'Dus + Blister / Strip'
  | 'Botol Sirup / Cairan'
  | 'Pot / Botol Tablet Plastik'
  | 'Tube Krim / Salep'
  | 'Sachet / Strip Foil'
  | 'Blister Kosong (Tanpa Sisa Obat)';

export interface PackagingInfo {
  kind: PackagingKind;
  layer: 'Kemasan primer' | 'Kemasan sekunder' | 'Kemasan primer + sekunder' | 'Kemasan primer kosong';
  material: string;
  routeSummary: string;
  sortingAdvice: string;
  isEmptyBlister?: boolean;
}

export const PACKAGING_CATALOG: Record<PackagingKind, PackagingInfo> = {
  'Blister / Strip Aluminium–PVC': {
    kind: 'Blister / Strip Aluminium–PVC',
    layer: 'Kemasan primer',
    material: 'Foil aluminium + plastik PVC/PVDC',
    routeSummary: 'Blister masih berisi obat → Wadah B3 · Blister kosong bersih → Jalur OLAH',
    sortingAdvice:
      'Jangan keluarkan tablet/kapsul satu per satu. Blister berisi sisa obat langsung masuk Wadah B3; hanya blister yang sudah kosong bersih yang masuk jalur OLAH.',
  },
  'Dus Karton (Kemasan Sekunder)': {
    kind: 'Dus Karton (Kemasan Sekunder)',
    layer: 'Kemasan sekunder',
    material: 'Karton kertas cetak (+ brosur kertas)',
    routeSummary: 'Dus & brosur → Wadah Daur Ulang · Kemasan primer di dalam → Wadah B3',
    sortingAdvice:
      'Pisahkan dus karton dan kertas brosur ke Wadah Daur Ulang (sobek/coret etiket nama pasien bila ada). Pastikan strip atau botol obat di dalamnya masuk Wadah B3.',
  },
  'Dus + Blister / Strip': {
    kind: 'Dus + Blister / Strip',
    layer: 'Kemasan primer + sekunder',
    material: 'Dus karton luar + blister aluminium–PVC',
    routeSummary: 'Pisahkan dus → Wadah Daur Ulang · Blister berisi obat → Wadah B3',
    sortingAdvice:
      'Keluarkan blister dari dus: dus & brosur masuk Wadah Daur Ulang, sedangkan blister berisi sisa obat masuk Wadah B3 sesuai tingkat risiko.',
  },
  'Botol Sirup / Cairan': {
    kind: 'Botol Sirup / Cairan',
    layer: 'Kemasan primer',
    material: 'Botol kaca amber / plastik PET-HDPE + tutup ulir',
    routeSummary: 'Botol tertutup rapat berisi sisa cairan → Wadah B3',
    sortingAdvice:
      'Jangan tuang sisa sirup/suspensi ke wastafel atau toilet. Biarkan tetap di dalam botol tertutup rapat dan masukkan ke Wadah B3; pisahkan dus luarnya ke Wadah Daur Ulang.',
  },
  'Pot / Botol Tablet Plastik': {
    kind: 'Pot / Botol Tablet Plastik',
    layer: 'Kemasan primer',
    material: 'Pot/botol plastik HDPE + tutup',
    routeSummary: 'Pot beserta sisa tablet/kapsul di dalamnya → Wadah B3',
    sortingAdvice:
      'Biarkan sisa tablet/kapsul tetap di dalam pot tertutup; coret atau lepas etiket nama pasien sebelum dimasukkan ke Wadah B3.',
  },
  'Tube Krim / Salep': {
    kind: 'Tube Krim / Salep',
    layer: 'Kemasan primer',
    material: 'Tube aluminium / plastik laminasi',
    routeSummary: 'Tube tertutup rapat → Wadah B3 (pisahkan dus luar)',
    sortingAdvice:
      'Pastikan tutup tube rapat agar sisa krim/salep tidak tercecer, lalu masukkan ke Wadah B3 sesuai golongan zat aktif.',
  },
  'Sachet / Strip Foil': {
    kind: 'Sachet / Strip Foil',
    layer: 'Kemasan primer',
    material: 'Foil laminasi aluminium–polietilen',
    routeSummary: 'Sachet berisi sisa serbuk/cairan → Wadah B3',
    sortingAdvice:
      'Lipat rapat sachet yang sudah terbuka agar serbuk/cairan tidak tumpah, lalu masukkan ke Wadah B3.',
  },
  'Blister Kosong (Tanpa Sisa Obat)': {
    kind: 'Blister Kosong (Tanpa Sisa Obat)',
    layer: 'Kemasan primer kosong',
    material: 'Foil aluminium + plastik PVC (tanpa residu tablet)',
    routeSummary: 'Blister kosong rumah tangga → Jalur OLAH (pemisahan Al & PVC)',
    sortingAdvice:
      'Seluruh kantong blister terdeteksi/dipilih kosong tanpa sisa obat. Sebaiknya dicatat melalui menu Setor Blister Kosong (OLAH), bukan drop box obat sisa.',
    isEmptyBlister: true,
  },
};

export const PACKAGING_KINDS = Object.keys(PACKAGING_CATALOG) as PackagingKind[];

export interface PackagingPrediction {
  kind: PackagingKind;
  confidence: Confidence;
  cues: string[];
}

export interface MedicineCandidate {
  product: Product;
  tradeName: string;
  reason: string;
}

export interface ScanResult {
  product: Product;
  glossy: boolean;
  values: Record<AiFieldKey, string>;
  confidence: Record<AiFieldKey, Confidence>;
  hints: Partial<Record<AiFieldKey, string>>;
  packaging: PackagingPrediction;
  candidates?: MedicineCandidate[];
  engineUsed?: 'vision-ai' | 'local-ocr' | 'barcode';
  ocrRawText?: string;
  detectedQrCode?: string;
  detectedQtyGiven?: number;
}

export function dictEntryToProduct(entry: MedicineDictEntry, customForm?: string, customStrength?: string, customName?: string): Product {
  const existing = productById(entry.id);
  const form = customForm || existing?.form || entry.defaultForm;
  const unit =
    /sirup|suspensi|cair|tetes|drop/i.test(form)
      ? 'botol'
      : /krim|salep|gel/i.test(form)
        ? 'tube'
        : /sachet|serbuk/i.test(form)
          ? 'sachet'
          : /kapsul/i.test(form)
            ? 'kapsul'
            : existing?.unit || entry.unit;

  return {
    id: existing?.id ?? entry.id,
    name: customName || entry.defaultName,
    active: entry.active,
    strength: customStrength || existing?.strength || entry.defaultStrength,
    form,
    unit,
    atc: entry.atc,
    antibiotic: entry.antibiotic,
    group: entry.group,
    defaultFreq: existing?.defaultFreq ?? 3,
    defaultDays: existing?.defaultDays ?? 5,
  };
}

/** Pencarian cepat katalog 220+ obat Indonesia untuk fitur pilih cepat / koreksi manual. */
export function searchIndonesianMedicines(query: string, limit = 6): MedicineCandidate[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const results: Array<{ score: number; cand: MedicineCandidate }> = [];

  for (const entry of INDONESIAN_MEDICINES) {
    let bestAlias = '';
    let bestScore = 0;

    if (entry.active.toLowerCase().includes(q)) {
      bestScore = entry.active.toLowerCase().startsWith(q) ? 100 : 85;
      bestAlias = entry.defaultName;
    }

    for (const alias of entry.aliases) {
      if (alias.includes(q)) {
        const sc = alias === q ? 110 : alias.startsWith(q) ? 96 : 80;
        if (sc > bestScore) {
          bestScore = sc;
          bestAlias = titleCaseBrand(alias);
        }
      }
    }

    if (bestScore > 0) {
      const prod = dictEntryToProduct(entry, undefined, undefined, bestAlias || entry.defaultName);
      results.push({
        score: bestScore,
        cand: {
          product: prod,
          tradeName: prod.name,
          reason: `${entry.active} · ${entry.group}`,
        },
      });
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit).map((r) => r.cand);
}

function titleCaseBrand(s: string): string {
  return s
    .split(/\s+/)
    .map((w) => {
      if (/^(ctm|obh|fg|cdr|omz)$/i.test(w)) return w.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    })
    .join(' ');
}

/**
 * Memisahkan angka dosis yang menempel pada huruf (mis. "AMOXICILLIN500MG" -> "AMOXICILLIN 500 MG")
 * tetapi memperbaiki salah baca huruf-angka di tengah kata (mis. "AM0X1C1LL1N" -> "amoxicillin").
 */
function extractCleanAlphaTokens(rawText: string): string[] {
  // Pisahkan deretan angka panjang >=2 digit (mis. 500, 100, 400, 2027) dari huruf di depannya
  const separated = rawText
    .replace(/([A-Za-z]{3,})(\d{2,4})\b/g, '$1 $2')
    .replace(/\b(\d{2,4})([A-Za-z]{3,})/g, '$1 $2');

  const rawWords = separated.split(/[^A-Za-z0-9]+/).filter((w) => w.length >= 3);
  const out: string[] = [];

  for (const w of rawWords) {
    // Abaikan token murni angka
    if (/^\d+$/.test(w)) continue;
    const letterCount = (w.match(/[A-Za-z]/g) ?? []).length;
    if (letterCount < 3) continue;

    // Substitusi digit yang terselip di dalam kata huruf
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
  score: number; // 0..1
  exact: boolean;
}

const GENERIC_SALT_WORDS = new Set(['trihydrate', 'besilate', 'hydrochloride', 'sodium', 'potassium', 'tablet', 'kapsul', 'kaplet', 'sirup']);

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

      // 1. Direct word/phrase match in raw or digit-normalized text
      if (compactAlias.length <= 4) {
        // Short acronyms like CTM, OBH, OMZ, CDR require word boundary so they don't match random substrings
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

      // 2. Token fuzzy edit distance & sliding-window partial blister text match
      for (const tok of tokens) {
        if (tok.length < 5) continue;

        // Full-word fuzzy match (tolerates 1–2 OCR character errors)
        const maxDist = compactAlias.length >= 9 ? 2 : 1;
        const dist = editDistance(tok, compactAlias);
        if (dist <= maxDist) {
          const sc = 0.86 - dist * 0.06;
          recordHit(entry, alias, sc, dist === 0);
          continue;
        }

        // Partial/cut-off blister foil match (e.g. "xicillin" inside "amoxicillin", "paraceta" inside "paracetamol")
        if (tok.length >= 6 && compactAlias.length >= 8) {
          if (compactAlias.includes(tok)) {
            const coverage = tok.length / compactAlias.length;
            if (coverage >= 0.58) {
              recordHit(entry, alias, 0.74 + coverage * 0.12, false);
              continue;
            }
          }
          // Sliding window of length tok.length across compactAlias allowing 1 typo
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

        // Trigram similarity for longer compound names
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

/**
 * Mencocokkan produk/golongan ATC ketika apoteker mengedit kolom zat aktif atau nama dagang secara manual.
 */
export function resolveProductFromFields(active: string, name: string, form: string, fallback: Product): Product {
  const qActive = active.trim();
  const qName = name.trim();
  const hits = rankMedicinesInText(`${qActive} ${qName}`);
  if (hits.length > 0 && hits[0].score >= 0.72) {
    return dictEntryToProduct(hits[0].entry, form || undefined, undefined, qName || undefined);
  }
  return {
    ...fallback,
    form: form || fallback.form,
  };
}

interface VisualMetrics {
  metallicSilverRatio: number;
  specularGlareRatio: number;
  cardboardFlatRatio: number;
  amberBottleRatio: number;
  pocketGridScore: number;
  aspectRatio: number;
  lowClarity: boolean;
  emptyPocketLikely: boolean;
}

function computeVisualMetrics(canvas: HTMLCanvasElement): VisualMetrics {
  const sampleSize = 200;
  const aspect = canvas.width / Math.max(1, canvas.height);
  const w = aspect >= 1 ? sampleSize : Math.max(60, Math.round(sampleSize * aspect));
  const h = aspect >= 1 ? Math.max(60, Math.round(sampleSize / aspect)) : sampleSize;

  const tmp = document.createElement('canvas');
  tmp.width = w;
  tmp.height = h;
  const ctx = tmp.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return {
      metallicSilverRatio: 0,
      specularGlareRatio: 0,
      cardboardFlatRatio: 0.5,
      amberBottleRatio: 0,
      pocketGridScore: 0,
      aspectRatio: aspect,
      lowClarity: false,
      emptyPocketLikely: false,
    };
  }
  ctx.drawImage(canvas, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const lum = new Float32Array(w * h);
  let metallic = 0;
  let glare = 0;
  let amber = 0;
  let brightWhite = 0;
  let coloredPrint = 0;
  let totalPixels = 0;

  const x0 = Math.floor(w * 0.1);
  const x1 = Math.ceil(w * 0.9);
  const y0 = Math.floor(h * 0.1);
  const y1 = Math.ceil(h * 0.9);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r = data[idx] / 255;
      const g = data[idx + 1] / 255;
      const b = data[idx + 2] / 255;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const d = max - min;
      const s = max === 0 ? 0 : d / max;
      const v = max;
      lum[y * w + x] = 0.299 * r + 0.587 * g + 0.114 * b;

      if (x < x0 || x >= x1 || y < y0 || y >= y1) continue;
      totalPixels++;

      if (v > 0.95 && s < 0.09) glare++;
      if (s < 0.14 && v >= 0.42 && v <= 0.91) metallic++;
      if (v > 0.82 && s < 0.1) brightWhite++;
      if (s >= 0.28 && v >= 0.25) coloredPrint++;

      if (d > 0.06 && s > 0.35 && v >= 0.12 && v <= 0.65 && max === r && g >= b) {
        const hue = 60 * ((g - b) / d);
        if (hue >= 14 && hue <= 46) amber++;
      }
    }
  }

  let edgeSum = 0;
  let edgeCount = 0;
  for (let y = y0 + 1; y < y1 - 1; y++) {
    for (let x = x0 + 1; x < x1 - 1; x++) {
      const gx = Math.abs(lum[y * w + (x + 1)] - lum[y * w + (x - 1)]);
      const gy = Math.abs(lum[(y + 1) * w + x] - lum[(y - 1) * w + x]);
      edgeSum += gx + gy;
      edgeCount++;
    }
  }
  const meanEdge = edgeSum / Math.max(1, edgeCount);

  let transitions = 0;
  const rows = [0.3, 0.42, 0.5, 0.58, 0.7].map((f) => Math.floor(h * f));
  for (const ry of rows) {
    let prevSign = 0;
    for (let x = x0 + 2; x < x1 - 2; x += 2) {
      const diff = lum[ry * w + x] - lum[ry * w + (x - 2)];
      if (Math.abs(diff) > 0.055) {
        const sign = diff > 0 ? 1 : -1;
        if (prevSign !== 0 && sign !== prevSign) transitions++;
        prevSign = sign;
      }
    }
  }
  const pocketGridScore = Math.min(1, transitions / 42);

  let flatBlocks = 0;
  let totalBlocks = 0;
  const bs = 8;
  for (let by = y0; by + bs < y1; by += bs) {
    for (let bx = x0; bx + bs < x1; bx += bs) {
      let sum = 0;
      let sumSq = 0;
      for (let dy = 0; dy < bs; dy++) {
        for (let dx = 0; dx < bs; dx++) {
          const val = lum[(by + dy) * w + (bx + dx)];
          sum += val;
          sumSq += val * val;
        }
      }
      const n = bs * bs;
      const mean = sum / n;
      const variance = Math.max(0, sumSq / n - mean * mean);
      if (Math.sqrt(variance) < 0.045) flatBlocks++;
      totalBlocks++;
    }
  }

  const metallicSilverRatio = metallic / Math.max(1, totalPixels);
  const specularGlareRatio = glare / Math.max(1, totalPixels);
  const cardboardFlatRatio = flatBlocks / Math.max(1, totalBlocks);
  const amberBottleRatio = amber / Math.max(1, totalPixels);
  const coloredRatio = coloredPrint / Math.max(1, totalPixels);

  const emptyPocketLikely =
    metallicSilverRatio > 0.46 &&
    pocketGridScore > 0.45 &&
    coloredRatio < 0.06 &&
    brightWhite < totalPixels * 0.18;

  return {
    metallicSilverRatio,
    specularGlareRatio,
    cardboardFlatRatio,
    amberBottleRatio,
    pocketGridScore,
    aspectRatio: aspect,
    lowClarity: meanEdge < 0.032,
    emptyPocketLikely,
  };
}

function predictPackaging(visuals: VisualMetrics, rawText: string, detectedForm: string): PackagingPrediction {
  const lower = rawText.toLowerCase();
  const cues: string[] = [];

  const hasSyrupCue = /\b(sirup|syrup|suspensi|suspension|eliksir|drop|tetes|\d+\s*ml)\b/i.test(lower) || /sirup|suspensi|tetes/i.test(detectedForm);
  const hasCreamCue = /\b(krim|cream|salep|ointment|gel\b|topikal|\d+\s*(g|gr|gram)\b)/i.test(lower) || /krim|salep|gel/i.test(detectedForm);
  const hasSachetCue = /\b(sachet|saset|serbuk\s+effervescent|oralit|pharolit|tolak\s*angin|antangin|komix|granul)\b/i.test(lower);
  const hasBoxCue = /\b(dus\b|box\b|isi\s+\d+\s*(strip|blister|amplop|botol)|het\s*rp|no\.?\s*reg|dkl\d|dbl\d|dtl\d|gkl\d|simpan\s+di\s+bawah|harus\s+dengan\s+resep)\b/i.test(lower);
  const hasBlisterCue = /\b(strip\b|blister\b|kapsul|capsule|tablet|kaplet|caplet|salut\s+selaput)\b/i.test(lower);
  const hasEmptyCue = /\b(kosong|empty)\b/i.test(lower);
  const hasBottleTabletCue = /\b(botol\s*@\s*\d+\s*(tablet|kapsul)|pot\s*@)\b/i.test(lower);

  if (hasSachetCue) {
    cues.push('Teks sediaan sachet / saset');
    return { kind: 'Sachet / Strip Foil', confidence: 'yakin', cues };
  }

  if (hasSyrupCue || visuals.amberBottleRatio > 0.18) {
    if (hasSyrupCue) cues.push('Teks sediaan cair / satuan ml');
    if (visuals.amberBottleRatio > 0.18) cues.push('Warna botol amber gelap');
    return {
      kind: 'Botol Sirup / Cairan',
      confidence: hasSyrupCue ? 'yakin' : 'periksa',
      cues: cues.length ? cues : ['Ciri visual botol cairan'],
    };
  }

  if (hasCreamCue) {
    cues.push('Teks sediaan topikal (krim/salep/gel)');
    return { kind: 'Tube Krim / Salep', confidence: 'yakin', cues };
  }

  if (hasBottleTabletCue) {
    cues.push('Teks kemasan botol/pot berisi tablet');
    return { kind: 'Pot / Botol Tablet Plastik', confidence: 'yakin', cues };
  }

  if (hasEmptyCue || (visuals.emptyPocketLikely && rawText.trim().length < 24)) {
    cues.push('Dominan foil metalik & cekungan kantong tanpa warna sediaan');
    return { kind: 'Blister Kosong (Tanpa Sisa Obat)', confidence: 'periksa', cues };
  }

  const metallicScore =
    visuals.metallicSilverRatio * 1.8 +
    visuals.pocketGridScore * 0.7 +
    (visuals.specularGlareRatio > 0.025 ? 0.25 : 0);
  const boxScore = visuals.cardboardFlatRatio * 1.1 + (hasBoxCue ? 0.85 : 0);

  if (hasBoxCue && metallicScore > 0.72) {
    cues.push('Teks informasi dus luar (komposisi/registrasi)');
    cues.push('Kilap foil & pola kantong blister');
    return { kind: 'Dus + Blister / Strip', confidence: 'yakin', cues };
  }

  if (hasBoxCue || (boxScore > metallicScore && rawText.trim().length > 35 && visuals.metallicSilverRatio < 0.34)) {
    if (hasBoxCue) cues.push('Penanda dus sekunder (No. Reg / HET / aturan simpan)');
    if (visuals.cardboardFlatRatio > 0.45) cues.push('Bidang karton cetak datar');
    return {
      kind: 'Dus Karton (Kemasan Sekunder)',
      confidence: hasBoxCue ? 'yakin' : 'periksa',
      cues: cues.length ? cues : ['Permukaan kotak karton cetak'],
    };
  }

  if (metallicScore >= 0.55 || hasBlisterCue) {
    if (visuals.metallicSilverRatio >= 0.25) cues.push('Reflektansi metalik foil aluminium');
    if (visuals.pocketGridScore >= 0.35) cues.push('Pola berulang kantong blister');
    if (hasBlisterCue) cues.push('Teks sediaan padat (tablet/kapsul/strip)');
    return {
      kind: 'Blister / Strip Aluminium–PVC',
      confidence: metallicScore >= 0.62 && (hasBlisterCue || rawText.trim().length >= 8) ? 'yakin' : 'periksa',
      cues: cues.length ? cues : ['Pola strip sediaan padat'],
    };
  }

  cues.push('Ciri permukaan belum spesifik — mohon konfirmasi jenis kemasan');
  return {
    kind: visuals.cardboardFlatRatio >= 0.5 ? 'Dus Karton (Kemasan Sekunder)' : 'Blister / Strip Aluminium–PVC',
    confidence: 'periksa',
    cues,
  };
}

const MONTH_MAP: Record<string, string> = {
  jan: '01', januari: '01',
  feb: '02', februari: '02',
  mar: '03', maret: '03',
  apr: '04', april: '04',
  may: '05', mei: '05',
  jun: '06', juni: '06',
  jul: '07', juli: '07',
  aug: '08', agu: '08', agustus: '08', ags: '08',
  sep: '09', sept: '09', september: '09',
  oct: '10', okt: '10', oktober: '10',
  nov: '11', nop: '11', november: '11',
  dec: '12', des: '12', desember: '12',
};

function extractExpiry(text: string): { value: string; confident: boolean } | null {
  const cleaned = text.replace(/[|]/g, '/');

  const labeledNumeric = cleaned.match(
    /\b(?:EXP(?:IRY|\.\s*DATE|IRED)?|ED|KEDALUWARSA|BAIK\s+SEBELUM)\s*[:.]?\s*(0?[1-9]|1[0-2])\s*[/\-.\s]\s*(20[2-3]\d|[2-3]\d)\b/i,
  );
  if (labeledNumeric) {
    const mm = labeledNumeric[1].padStart(2, '0');
    const yy = labeledNumeric[2].length === 2 ? `20${labeledNumeric[2]}` : labeledNumeric[2];
    return { value: `${mm}/${yy}`, confident: true };
  }

  const labeledAlpha = cleaned.match(
    /\b(?:EXP(?:IRY|\.\s*DATE)?|ED|KEDALUWARSA)?\s*[:.]?\s*(JAN(?:UARI)?|FEB(?:RUARI)?|MAR(?:ET)?|APR(?:IL)?|MAY|MEI|JUN(?:I)?|JUL(?:I)?|AUG|AGU(?:STUS)?|AGS|SEP(?:T(?:EMBER)?)?|OCT|OKT(?:OBER)?|NOV(?:EMBER)?|NOP|DEC|DES(?:EMBER)?)\s*[/\-.\s]?\s*(20[2-3]\d|[2-3]\d)\b/i,
  );
  if (labeledAlpha) {
    const mm = MONTH_MAP[labeledAlpha[1].toLowerCase()];
    const yy = labeledAlpha[2].length === 2 ? `20${labeledAlpha[2]}` : labeledAlpha[2];
    if (mm) return { value: `${mm}/${yy}`, confident: Boolean(/exp|ed/i.test(labeledAlpha[0])) };
  }

  const allDates = [...cleaned.matchAll(/\b(0[1-9]|1[0-2])\s*[/\-.]\s*(20[2-3]\d)\b/g)];
  if (allDates.length > 0) {
    allDates.sort((a, b) => Number(b[2]) * 12 + Number(b[1]) - (Number(a[2]) * 12 + Number(a[1])));
    const top = allDates[0];
    return { value: `${top[1]}/${top[2]}`, confident: false };
  }

  return null;
}

function extractBatch(text: string): { value: string; confident: boolean } | null {
  const labeled = text.match(
    /\b(?:NO\.?\s*(?:BATCH|BETS)|BATCH(?:\s*NO\.?)?|BETS|LOT|BN)\s*[:.]?\s*([A-Z0-9][A-Z0-9-]{3,11})\b/i,
  );
  if (labeled) {
    const candidate = labeled[1].toUpperCase();
    if (!/^(DATE|EXP|MFG|REG|BPOM)$/.test(candidate) && /\d/.test(candidate)) {
      return { value: candidate, confident: true };
    }
  }
  return null;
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

function formatTradeNameFromMatch(hit: RankedMatch | null, rawText: string, strength: string | null): string {
  if (hit) {
    const isSalt = GENERIC_SALT_WORDS.has(hit.matchedAlias.toLowerCase());
    const baseName = isSalt ? hit.entry.active : titleCaseBrand(hit.matchedAlias);
    const numOnly = strength?.match(/^\d+(?:,\d+)?/)?.[0];
    if (numOnly && !baseName.includes(numOnly) && baseName.toLowerCase() === hit.entry.active.toLowerCase()) {
      return `${baseName} ${numOnly}`;
    }
    return baseName;
  }

  const stopWords = /^(KOMPOSISI|INDIKASI|ATURAN|DOSIS|PERINGATAN|SIMPAN|DIPRODUKSI|MANUFACTURED|BATCH|BETS|EXP|KEDALUWARSA|HARUS|DENGAN|RESEP|DOKTER|TABLET|KAPSUL|KAPLET|SIRUP|STRIP|BLISTER|NETTO|ISI|HET|NO|REG|DKL|DBL|DTL|GKL)$/i;
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/[^A-Za-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((l) => l.length >= 4 && l.length <= 32);

  for (const line of lines) {
    const words = line.split(' ').filter((w) => /[A-Za-z]{3,}/.test(w) && !stopWords.test(w));
    if (words.length >= 1 && words.length <= 3) {
      return words
        .slice(0, 2)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
    }
  }
  return '';
}

/** Decode QR / 2D barcode from an HTMLCanvasElement using native BarcodeDetector or jsQR fallback. */
export async function detectBarcodeFromCanvas(canvas: HTMLCanvasElement): Promise<string | null> {
  const AnyWin = window as unknown as {
    BarcodeDetector?: new (opts?: { formats: string[] }) => {
      detect: (src: HTMLCanvasElement) => Promise<Array<{ rawValue?: string }>>;
    };
  };
  if (typeof AnyWin.BarcodeDetector === 'function') {
    try {
      const detector = new AnyWin.BarcodeDetector({
        formats: ['qr_code', 'data_matrix', 'ean_13', 'ean_8', 'code_128', 'upc_a'],
      });
      const codes = await detector.detect(canvas);
      const val = codes.find((c) => c.rawValue && c.rawValue.trim().length > 0)?.rawValue?.trim();
      if (val) return val;
    } catch {
      /* fall back to jsQR */
    }
  }

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const qr = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: 'attemptBoth' });
  return qr?.data?.trim() || null;
}

/** Parse a decoded barcode / SISA QR / BPOM GS1 2D string into a ScanResult. */
export function buildResultFromBarcodePayload(payload: string): ScanResult {
  const sisaMatch = payload.match(/\/warga\/(SISA-[A-Z0-9]+)(?:\?([^\s#]+))?/i);
  if (sisaMatch) {
    const code = sisaMatch[1].toUpperCase();
    const params = new URLSearchParams(sisaMatch[2] ?? '');
    const pId = params.get('p') ?? 'amoxa500';
    const freq = Number(params.get('f') ?? '0');
    const days = Number(params.get('h') ?? '0');
    const prod = productById(pId) ?? PRODUCTS[0];
    const qtyGiven = freq > 0 && days > 0 ? freq * days : undefined;
    return {
      product: prod,
      glossy: false,
      engineUsed: 'barcode',
      values: {
        name: prod.name,
        active: prod.active,
        strength: prod.strength,
        form: prod.form,
        batch: '',
        expiry: '',
      },
      confidence: {
        name: 'yakin',
        active: 'yakin',
        strength: 'yakin',
        form: 'yakin',
        batch: 'periksa',
        expiry: 'periksa',
      },
      hints: {
        batch: 'QR CEGAH tidak menyimpan nomor bets — mohon baca dari kemasan fisik.',
        expiry: 'QR CEGAH tidak menyimpan kedaluwarsa — mohon baca dari kemasan fisik.',
      },
      packaging: {
        kind: prod.form === 'Suspensi' ? 'Botol Sirup / Cairan' : 'Blister / Strip Aluminium–PVC',
        confidence: 'yakin',
        cues: [`Terbaca dari QR SISA (${code})`],
      },
      ocrRawText: payload,
      detectedQrCode: code,
      detectedQtyGiven: qtyGiven,
    };
  }

  const gs1Exp = payload.match(/(?:\(17\)|\b17)(\d{2})(0[1-9]|1[0-2])(\d{2})/);
  const gs1Batch = payload.match(/(?:\(10\))([A-Z0-9-]{4,14})/i);
  const nieMatch = payload.match(/\b((?:DKL|DBL|DTL|GKL|DKI|SD|SI)\d{8,12}[A-Z0-9]*)\b/i);

  const ranked = rankMedicinesInText(payload);
  const top = ranked[0] ?? null;
  const form = extractForm(payload);
  const strength = extractStrength(payload);
  const expParsed = gs1Exp ? { value: `${gs1Exp[2]}/20${gs1Exp[1]}`, confident: true } : extractExpiry(payload);
  const batchParsed = gs1Batch ? { value: gs1Batch[1].toUpperCase(), confident: true } : extractBatch(payload);

  const tradeName = formatTradeNameFromMatch(top, payload, strength);
  const prod = top ? dictEntryToProduct(top.entry, form ?? undefined, strength ?? undefined, tradeName || undefined) : PRODUCTS[0];

  const cues = [`Data kode: ${payload.slice(0, 44)}${payload.length > 44 ? '…' : ''}`];
  if (nieMatch) cues.push(`NIE BPOM: ${nieMatch[1].toUpperCase()}`);

  return {
    product: prod,
    glossy: false,
    engineUsed: 'barcode',
    values: {
      name: top ? tradeName || prod.name : '',
      active: top ? prod.active : '',
      strength: strength ?? (top ? prod.strength : ''),
      form: form ?? (top ? prod.form : 'Tablet'),
      batch: batchParsed?.value ?? '',
      expiry: expParsed?.value ?? '',
    },
    confidence: {
      name: top ? 'yakin' : 'periksa',
      active: top ? 'yakin' : 'periksa',
      strength: strength || top ? 'yakin' : 'periksa',
      form: form || top ? 'yakin' : 'periksa',
      batch: batchParsed ? 'yakin' : 'periksa',
      expiry: expParsed ? 'yakin' : 'periksa',
    },
    hints: {
      ...(!top
        ? {
            name: 'Barcode hanya memuat nomor seri/GTIN — silakan ketik atau pilih nama obat pada kemasan.',
            active: 'Isi zat aktif sesuai cetakan pada kemasan.',
          }
        : {}),
      ...(!batchParsed ? { batch: 'Nomor bets tidak termuat di kode ini — periksa cetakan pada kemasan.' } : {}),
      ...(!expParsed ? { expiry: 'Tanggal kedaluwarsa tidak termuat di kode ini — periksa cetakan pada kemasan.' } : {}),
    },
    packaging: {
      kind: nieMatch || gs1Exp ? 'Dus Karton (Kemasan Sekunder)' : 'Dus + Blister / Strip',
      confidence: nieMatch || gs1Exp ? 'yakin' : 'periksa',
      cues,
    },
    ocrRawText: payload,
  };
}

// ==================== MULTIMODAL GEMINI 2.5 FLASH VISION ENGINE ====================

interface GeminiVisionPayload {
  recognized: boolean;
  tradeName: string;
  activeIngredient: string;
  strength: string;
  dosageForm: string;
  batchNumber: string;
  expiryDate: string;
  atcCode: string;
  antibiotic: boolean;
  group: string;
  packagingKind: PackagingKind;
  visualCues: string[];
  uncertainFields: AiFieldKey[];
}

async function analyzeWithGeminiVision(
  canvas: HTMLCanvasElement,
  apiKey: string,
  onProgress?: (msg: string) => void,
): Promise<ScanResult | null> {
  onProgress?.('Menganalisis foto kemasan dengan AI Vision…');

  // Resize to max 1024px JPEG for fast, sharp multimodal inference
  const maxDim = 1024;
  const scale = Math.max(canvas.width, canvas.height) > maxDim ? maxDim / Math.max(canvas.width, canvas.height) : 1;
  const sendCanvas = document.createElement('canvas');
  sendCanvas.width = Math.max(1, Math.round(canvas.width * scale));
  sendCanvas.height = Math.max(1, Math.round(canvas.height * scale));
  sendCanvas.getContext('2d')?.drawImage(canvas, 0, 0, sendCanvas.width, sendCanvas.height);

  const dataUrl = sendCanvas.toDataURL('image/jpeg', 0.86);
  const base64Data = dataUrl.split(',')[1];
  if (!base64Data) return null;

  const prompt = `Anda adalah asisten apoteker Indonesia untuk pemilahan obat sisa rumah tangga (SISA).
Analisis foto kemasan obat berikut (bisa berupa blister/strip aluminium-PVC, dus karton obat, botol sirup/tetes, tube krim/salep, sachet, atau blister kosong; teks mungkin miring/terbalik/sebagian terpotong).
Kenali merek dagang Indonesia (mis. Promag, Panadol, Bodrex, Sanmol, Amoxsan, Mefinal, Cataflam, Ponstan, Amlodipine, Cefixime, OBH Combi, Tolak Angin, Enervon-C, dll.) atau nama generiknya, lalu petakan zat aktifnya dalam Bahasa Indonesia beserta kode ATC WHO yang tepat.
Kembalikan HANYA objek JSON valid dengan skema berikut (jangan sertakan angka persentase akurasi apa pun di visualCues):
{
  "recognized": boolean,
  "tradeName": "nama dagang/produk pada kemasan, kosongkan jika tidak terlihat",
  "activeIngredient": "nama zat aktif utama dalam Bahasa Indonesia (mis. Amoksisilin, Parasetamol, Antasida, Asam mefenamat, Amlodipin)",
  "strength": "kekuatan dosis mis. 500 mg, 5 mg, 60 ml, 0,1% (kosongkan jika ragu)",
  "dosageForm": "pilih salah satu: Tablet | Kaplet | Kapsul | Sirup | Suspensi | Krim | Salep | Gel | Serbuk | Tetes",
  "batchNumber": "nomor bets/lot jika terbaca jelas, atau string kosong",
  "expiryDate": "format BB/TTTT mis. 08/2027 jika terbaca jelas, atau string kosong",
  "atcCode": "kode ATC WHO mis. J01CA04, N02BE01, A02AD, M01AG01, C08CA01",
  "antibiotic": boolean,
  "group": "golongan farmakologi singkat mis. Penisilin, Analgesik-antipiretik, Antasida, AINS",
  "packagingKind": "pilih TEPAT SATU dari: Blister / Strip Aluminium–PVC | Dus Karton (Kemasan Sekunder) | Dus + Blister / Strip | Botol Sirup / Cairan | Pot / Botol Tablet Plastik | Tube Krim / Salep | Sachet / Strip Foil | Blister Kosong (Tanpa Sisa Obat)",
  "visualCues": ["2-3 ciri visual/teks singkat yang terlihat di foto tanpa angka persentase"],
  "uncertainFields": ["daftar key dari: name, active, strength, form, batch, expiry yang buram/tidak terlihat jelas"]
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
              parts: [
                { text: prompt },
                { inlineData: { mimeType: 'image/jpeg', data: base64Data } },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        }),
      },
    );

    if (!resp.ok) return null;
    const json = (await resp.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const textPart = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!textPart) return null;

    const parsed = JSON.parse(textPart) as Partial<GeminiVisionPayload>;
    const validKind: PackagingKind =
      parsed.packagingKind && PACKAGING_KINDS.includes(parsed.packagingKind)
        ? parsed.packagingKind
        : 'Blister / Strip Aluminium–PVC';

    // Cross-match with local Indonesian database for canonical ATC & unit consistency
    const dictHits = rankMedicinesInText(`${parsed.tradeName ?? ''} ${parsed.activeIngredient ?? ''}`);
    const topDict = dictHits[0]?.score >= 0.76 ? dictHits[0].entry : null;

    const form = parsed.dosageForm?.trim() || topDict?.defaultForm || 'Tablet';
    const strength = parsed.strength?.trim() || topDict?.defaultStrength || '';
    const tradeName = parsed.tradeName?.trim() || topDict?.defaultName || '';
    const active = parsed.activeIngredient?.trim() || topDict?.active || '';
    const atc = (parsed.atcCode?.trim().toUpperCase() || topDict?.atc || 'N02BE01').replace(/[^A-Z0-9]/g, '');
    const antibiotic = typeof parsed.antibiotic === 'boolean' ? parsed.antibiotic : Boolean(topDict?.antibiotic || atc.startsWith('J01'));
    const group = parsed.group?.trim() || topDict?.group || 'Obat umum';

    const unit =
      /sirup|suspensi|tetes/i.test(form)
        ? 'botol'
        : /krim|salep|gel/i.test(form)
          ? 'tube'
          : /serbuk|sachet/i.test(form)
            ? 'sachet'
            : /kapsul/i.test(form)
              ? 'kapsul'
              : 'tablet';

    const product: Product = topDict
      ? dictEntryToProduct(topDict, form, strength || undefined, tradeName || undefined)
      : {
          id: `vision-${Date.now()}`,
          name: tradeName || active || 'Obat Terpindai',
          active: active || 'Periksa kemasan',
          strength: strength || '—',
          form,
          unit,
          atc: atc || 'N02BE01',
          antibiotic,
          group,
          defaultFreq: 3,
          defaultDays: 5,
        };

    const uncertainSet = new Set<AiFieldKey>(Array.isArray(parsed.uncertainFields) ? parsed.uncertainFields : []);
    if (!tradeName) uncertainSet.add('name');
    if (!active) uncertainSet.add('active');
    if (!strength) uncertainSet.add('strength');
    if (!parsed.batchNumber?.trim()) uncertainSet.add('batch');
    if (!parsed.expiryDate?.trim()) uncertainSet.add('expiry');
    if (!parsed.recognized) {
      uncertainSet.add('name');
      uncertainSet.add('active');
    }

    const values: Record<AiFieldKey, string> = {
      name: tradeName,
      active,
      strength,
      form,
      batch: parsed.batchNumber?.trim() ?? '',
      expiry: parsed.expiryDate?.trim() ?? '',
    };

    const confidence: Record<AiFieldKey, Confidence> = {
      name: uncertainSet.has('name') ? 'periksa' : 'yakin',
      active: uncertainSet.has('active') ? 'periksa' : 'yakin',
      strength: uncertainSet.has('strength') ? 'periksa' : 'yakin',
      form: uncertainSet.has('form') ? 'periksa' : 'yakin',
      batch: uncertainSet.has('batch') ? 'periksa' : 'yakin',
      expiry: uncertainSet.has('expiry') ? 'periksa' : 'yakin',
    };

    const hints: Partial<Record<AiFieldKey, string>> = {};
    if (confidence.name === 'periksa') hints.name = 'Pastikan nama dagang sesuai tulisan utama pada kemasan.';
    if (confidence.active === 'periksa') hints.active = 'Pastikan zat aktif sesuai komposisi pada kemasan.';
    if (confidence.strength === 'periksa') hints.strength = 'Cocokkan angka kekuatan dosis (mg/ml/%) dengan cetakan kemasan.';
    if (confidence.batch === 'periksa') hints.batch = 'Nomor bets kecil/timbul belum terlihat jelas — mohon isi dari tepi kemasan.';
    if (confidence.expiry === 'periksa') hints.expiry = 'Tanggal kedaluwarsa belum terlihat penuh — mohon isi format BB/TTTT.';

    const rawCues = Array.isArray(parsed.visualCues)
      ? parsed.visualCues.map((c) => String(c).replace(/\b\d+\s*%/g, '').trim()).filter(Boolean)
      : [];

    const candidates: MedicineCandidate[] = dictHits.slice(0, 3).map((h) => {
      const p = dictEntryToProduct(h.entry, form, strength || undefined);
      return { product: p, tradeName: p.name, reason: `${h.entry.active} (${h.entry.group})` };
    });

    return {
      product,
      glossy: validKind === 'Blister / Strip Aluminium–PVC' || validKind === 'Blister Kosong (Tanpa Sisa Obat)',
      engineUsed: 'vision-ai',
      values,
      confidence,
      hints,
      packaging: {
        kind: validKind,
        confidence: parsed.recognized ? 'yakin' : 'periksa',
        cues: rawCues.length > 0 ? rawCues.slice(0, 3) : ['Dianalisis langsung dari citra kemasan'],
      },
      candidates: candidates.length > 1 ? candidates : undefined,
      ocrRawText: [tradeName, active, strength, form, parsed.batchNumber, parsed.expiryDate].filter(Boolean).join(' · '),
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

// ==================== MULTI-PASS LOCAL OCR ENGINE (PSM 11 + ROTATION + INVERTED BANNER) ====================

function prepareOcrVariantCanvas(
  src: HTMLCanvasElement,
  opts: { rotateDeg?: 0 | 90 | 270; invertBanner?: boolean; centerCrop?: boolean },
): HTMLCanvasElement {
  const cropMargin = opts.centerCrop ? 0.08 : 0;
  const sx = Math.round(src.width * cropMargin);
  const sy = Math.round(src.height * cropMargin);
  const sw = Math.max(1, src.width - sx * 2);
  const sh = Math.max(1, src.height - sy * 2);

  const maxDim = 1150;
  const scale = Math.max(sw, sh) > maxDim ? maxDim / Math.max(sw, sh) : Math.max(sw, sh) < 540 ? 1.65 : 1;
  const dw = Math.max(1, Math.round(sw * scale));
  const dh = Math.max(1, Math.round(sh * scale));

  const rot = opts.rotateDeg ?? 0;
  const out = document.createElement('canvas');
  out.width = rot === 90 || rot === 270 ? dh : dw;
  out.height = rot === 90 || rot === 270 ? dw : dh;

  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx) return out;

  ctx.save();
  if (rot === 90) {
    ctx.translate(out.width, 0);
    ctx.rotate(Math.PI / 2);
  } else if (rot === 270) {
    ctx.translate(0, out.height);
    ctx.rotate(-Math.PI / 2);
  }
  ctx.drawImage(src, sx, sy, sw, sh, 0, 0, dw, dh);
  ctx.restore();

  const imgData = ctx.getImageData(0, 0, out.width, out.height);
  const d = imgData.data;
  const w = out.width;
  const h = out.height;
  const gray = new Float32Array(w * h);

  // Histogram ignoring extreme glare (>248) and black borders (<10)
  const hist = new Uint32Array(256);
  let validSamples = 0;

  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    // Use minimum RGB channel for colored brand print on white, or luminance for inverted white-on-color banners
    let l = opts.invertBanner
      ? 255 - (0.299 * r + 0.587 * g + 0.114 * b)
      : Math.min(0.299 * r + 0.587 * g + 0.114 * b, 0.5 * Math.min(r, g, b) + 0.5 * (0.299 * r + 0.587 * g + 0.114 * b));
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

  // Stretch + light 4-neighbor unsharp mask to sharpen embossed & small blister text
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const center = gray[p];
      let sharp = center;
      if (x > 0 && x < w - 1 && y > 0 && y < h - 1) {
        const blur = (gray[p - 1] + gray[p + 1] + gray[p - w] + gray[p + w]) * 0.25;
        sharp = center + (center - blur) * 0.75;
      }
      let norm = ((sharp - pLow) / span) * 255;
      norm = Math.max(0, Math.min(255, norm));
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

/**
 * Mencocokkan sidik visual foto terhadap 87 foto referensi kemasan obat asli pasaran Indonesia
 * menggunakan 64-bit perceptual difference hash (dHash) + kemiripan warna kemasan.
 */
function matchRealPackagingVisual(
  rawColorCanvas: HTMLCanvasElement,
): { imgEntry: RealMedicineImageEntry; dictEntry: MedicineDictEntry; distance: number } | null {
  const fullSig = computeCanvasDHash(rawColorCanvas, 0);
  const cropSig = computeCanvasDHash(rawColorCanvas, 0.1);

  let best: { imgEntry: RealMedicineImageEntry; distance: number; colorDiff: number } | null = null;

  for (const ref of REAL_MEDICINE_IMAGES) {
    const entropyBits = countBitsHex64(ref.dhash);
    // Abaikan referensi berlatar putih polos yang kurang memiliki struktur tepi unik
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
            latestProgressCb('Membaca teks & merek pada kemasan…');
          } else if (m.status.includes('loading') || m.status.includes('initializing')) {
            latestProgressCb('Menyiapkan mesin pembaca optik (OCR)…');
          }
        },
      });
      // PSM 11 = SPARSE_TEXT: krusial agar logo merek besar & teks tersebar di kemasan/blister tidak dilewati!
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
  const timeoutMs = 24000;
  const ocrJob = (async () => {
    const worker = await getOcrWorker(onProgress);
    const collected: string[] = [];

    // Pass 1: 0° unsharp & glare-clipped contrast
    onProgress?.('Membaca teks utama kemasan…');
    const c0 = prepareOcrVariantCanvas(rawColorCanvas, { rotateDeg: 0, centerCrop: false });
    const r0 = await worker.recognize(c0);
    if (r0.data.text?.trim()) collected.push(r0.data.text.trim());

    // Pass 2: 0° inverted banner pass (catches white brand logos on colored green/red/blue banners like Promag, Panadol, Bodrex)
    let hits = rankMedicinesInText(collected.join('\n'));
    if (!hits[0] || hits[0].score < 0.85) {
      onProgress?.('Membaca logo merek berwarna pada kemasan…');
      const cInv = prepareOcrVariantCanvas(rawColorCanvas, { rotateDeg: 0, invertBanner: true, centerCrop: true });
      const rInv = await worker.recognize(cInv);
      if (rInv.data.text?.trim()) collected.push(rInv.data.text.trim());
      hits = rankMedicinesInText(collected.join('\n'));
    }

    // Pass 3: 90° rotation pass (catches vertically held blister strips, bottles, & tubes!)
    if (!hits[0] || hits[0].score < 0.78) {
      onProgress?.('Memeriksa teks kemasan arah vertikal (90°)…');
      const c90 = prepareOcrVariantCanvas(rawColorCanvas, { rotateDeg: 90, centerCrop: true });
      const r90 = await worker.recognize(c90);
      if (r90.data.text?.trim()) collected.push(r90.data.text.trim());
      hits = rankMedicinesInText(collected.join('\n'));
    }

    // Pass 4: 270° rotation pass if still unmatched
    if (!hits[0] || hits[0].score < 0.75) {
      onProgress?.('Memeriksa orientasi berlawanan (270°)…');
      const c270 = prepareOcrVariantCanvas(rawColorCanvas, { rotateDeg: 270, centerCrop: true });
      const r270 = await worker.recognize(c270);
      if (r270.data.text?.trim()) collected.push(r270.data.text.trim());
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

/**
 * Menganalisis foto kemasan secara nyata di browser:
 * 1. Deteksi 2D QR / barcode bila ada di dalam foto
 * 2. Bila API key AI Vision aktif, gunakan Gemini 2.5 Flash Multimodal Vision
 * 3. Analisis fitur visual permukaan kemasan + Multi-pass OCR (PSM 11, inversi warna logo, & rotasi vertikal) + kamus 220+ obat Indonesia
 */
export async function analyzePackagingPhoto(
  source: Blob | HTMLCanvasElement,
  onProgress?: (statusText: string) => void,
  fileNameHint = '',
): Promise<ScanResult> {
  onProgress?.('Memproses citra & mengenali bentuk kemasan…');

  let rawColorCanvas: HTMLCanvasElement;
  if (source instanceof HTMLCanvasElement) {
    rawColorCanvas = source;
  } else {
    const { img, revoke } = await loadImageElement(source);
    try {
      const c = document.createElement('canvas');
      const maxDim = 1280;
      const scale = Math.max(img.width, img.height) > maxDim ? maxDim / Math.max(img.width, img.height) : 1;
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
      rawColorCanvas = c;
    } finally {
      revoke?.();
    }
  }

  // 1. Check readable SISA QR / 2D barcode first
  const barcodePayload = await detectBarcodeFromCanvas(rawColorCanvas);
  if (barcodePayload && /\/warga\/SISA-/i.test(barcodePayload)) {
    return buildResultFromBarcodePayload(barcodePayload);
  }

  // 2. Try Multimodal Gemini 2.5 Flash Vision if API key is configured
  const visionKey = getSavedVisionApiKey();
  if (visionKey) {
    const visionResult = await analyzeWithGeminiVision(rawColorCanvas, visionKey, onProgress);
    if (visionResult) return visionResult;
  }

  // 3. Visual surface & geometry analysis + Multi-Pass PSM-11 OCR
  const visuals = computeVisualMetrics(rawColorCanvas);
  const ocrText = await runMultiPassOcr(rawColorCanvas, onProgress);
  const cleanFileHint = /^img[_-]?\d+|^image|^photo|^dsc|^pxl|^whatsapp/i.test(fileNameHint)
    ? ''
    : fileNameHint.replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[_.-]+/g, ' ');
  const combinedSearchText = [ocrText, barcodePayload ?? '', cleanFileHint].filter(Boolean).join('\n');

  onProgress?.('Mencocokkan merek/zat aktif & memprediksi jenis kemasan…');

  const ranked = rankMedicinesInText(combinedSearchText);
  const visualRef = matchRealPackagingVisual(rawColorCanvas);
  if (visualRef) {
    const visualScore = visualRef.distance <= 6 ? 0.93 : 0.82;
    const existingIdx = ranked.findIndex((r) => r.entry.id === visualRef.dictEntry.id);
    if (existingIdx >= 0) {
      if (visualScore > ranked[existingIdx].score) {
        ranked[existingIdx] = {
          entry: visualRef.dictEntry,
          score: visualScore,
          matchedAlias: visualRef.imgEntry.keywords[0] || ranked[existingIdx].matchedAlias,
          exact: visualRef.distance <= 6 || ranked[existingIdx].exact,
        };
      }
    } else {
      ranked.push({
        entry: visualRef.dictEntry,
        score: visualScore,
        matchedAlias: visualRef.imgEntry.keywords[0] || visualRef.imgEntry.slug,
        exact: visualRef.distance <= 6,
      });
    }
    ranked.sort((a, b) => b.score - a.score);
  }

  const topHit = ranked[0] ?? null;
  const detectedStrength = extractStrength(ocrText);
  const detectedForm = extractForm(ocrText);
  const detectedExpiry = extractExpiry(ocrText);
  const detectedBatch = extractBatch(ocrText);
  const packaging = predictPackaging(visuals, ocrText, detectedForm ?? '');
  if (/\bisi\s*:\s*\d+\s*(tablet|kaplet|kapsul)\b/i.test(ocrText)) {
    packaging.cues = [
      'Kemasan strip ritel Indonesia (tertera jumlah isi tablet/kaplet)',
      ...packaging.cues.slice(0, 2),
    ];
  }

  const inferredForm =
    detectedForm ??
    topHit?.entry.defaultForm ??
    (packaging.kind === 'Botol Sirup / Cairan'
      ? 'Sirup'
      : packaging.kind === 'Tube Krim / Salep'
        ? 'Krim'
        : packaging.kind === 'Sachet / Strip Foil'
          ? 'Serbuk'
          : 'Tablet');

  const tradeName = formatTradeNameFromMatch(topHit, ocrText, detectedStrength);
  const product = topHit
    ? dictEntryToProduct(topHit.entry, inferredForm, detectedStrength ?? undefined, tradeName || undefined)
    : {
        ...PRODUCTS[10],
        id: 'scan-manual',
        name: tradeName,
        active: '',
        strength: detectedStrength ?? '',
        form: inferredForm,
      };

  const glossy =
    packaging.kind === 'Blister / Strip Aluminium–PVC' ||
    packaging.kind === 'Blister Kosong (Tanpa Sisa Obat)' ||
    visuals.specularGlareRatio > 0.03;

  const strongMatch = Boolean(topHit && topHit.score >= 0.84);
  const mediumMatch = Boolean(topHit && topHit.score >= 0.72);

  const values: Record<AiFieldKey, string> = {
    name: tradeName || (topHit ? product.name : ''),
    active: topHit ? product.active : '',
    strength: detectedStrength ?? (topHit ? product.strength : ''),
    form: inferredForm,
    batch: detectedBatch?.value ?? '',
    expiry: detectedExpiry?.value ?? '',
  };

  const confidence: Record<AiFieldKey, Confidence> = {
    name: strongMatch ? 'yakin' : 'periksa',
    active: strongMatch ? 'yakin' : 'periksa',
    strength: detectedStrength || strongMatch ? 'yakin' : 'periksa',
    form: detectedForm || strongMatch ? 'yakin' : 'periksa',
    batch: detectedBatch?.confident ? 'yakin' : 'periksa',
    expiry: detectedExpiry?.confident ? 'yakin' : 'periksa',
  };

  const hints: Partial<Record<AiFieldKey, string>> = {};
  if (confidence.name === 'periksa') {
    hints.name = mediumMatch
      ? `Terdeteksi mirip "${values.name}" dari potongan teks — pastikan sesuai kemasan atau pilih kandidat di atas.`
      : visuals.lowClarity
        ? 'Foto agak buram/silau — cari nama obat di kotak pencarian cepat di atas atau aktifkan AI Vision untuk foto sulit.'
        : 'Tulisan merek dekoratif/kecil belum terbaca penuh — gunakan pencarian cepat obat di atas atau ketik manual.';
  }
  if (confidence.active === 'periksa') {
    hints.active = mediumMatch
      ? `Perkiraan zat aktif "${product.active}" — mohon konfirmasi sesuai komposisi pada kemasan.`
      : 'Pilih obat di kotak pencarian cepat atau ketik zat aktif agar klasifikasi ATC terhitung otomatis.';
  }
  if (confidence.strength === 'periksa') {
    hints.strength = values.strength
      ? 'Kekuatan diisi dari dosis standar obat tersebut — cocokkan kembali dengan angka mg/ml di kemasan.'
      : 'Kekuatan dosis (mg/ml) belum terbaca — mohon isi dari cetakan kemasan.';
  }
  if (confidence.form === 'periksa') {
    hints.form = 'Bentuk sediaan diperkirakan dari jenis kemasan — periksa kembali (Tablet/Kapsul/Sirup/Krim).';
  }
  if (confidence.batch === 'periksa') {
    hints.batch = glossy
      ? 'Cetakan nomor bets timbul (emboss) pada blister/foil mengilap tipis — mohon cocokkan langsung.'
      : 'Nomor bets belum terbaca — periksa sisi samping dus atau tepi strip.';
  }
  if (confidence.expiry === 'periksa') {
    hints.expiry = values.expiry
      ? 'Tanggal terdeteksi tanpa label EXP eksplisit — pastikan ini tanggal kedaluwarsa (BB/TTTT).'
      : 'Tanggal kedaluwarsa belum terbaca jelas — mohon isi format BB/TTTT (mis. 08/2027).';
  }

  const candidates: MedicineCandidate[] = ranked.slice(0, 3).map((r) => {
    const tName = formatTradeNameFromMatch(r, ocrText, detectedStrength);
    const p = dictEntryToProduct(r.entry, inferredForm, detectedStrength ?? undefined, tName || undefined);
    return {
      product: p,
      tradeName: p.name,
      reason: `${r.entry.active} · ${r.entry.group}`,
    };
  });

  return {
    product,
    glossy,
    engineUsed: 'local-ocr',
    values,
    confidence,
    hints,
    packaging,
    candidates: candidates.length > 0 ? candidates : undefined,
    ocrRawText: ocrText || barcodePayload || undefined,
  };
}

/** Prediksi jenis kemasan yang konsisten untuk 8 kartu Foto Contoh bawaan. */
export function packagingForSample(s: SamplePhoto, product: Product): PackagingPrediction {
  if (product.form === 'Suspensi' || product.unit === 'botol') {
    return {
      kind: 'Botol Sirup / Cairan',
      confidence: 'yakin',
      cues: ['Bentuk botol cairan & label melengkung', `Sediaan ${product.form.toLowerCase()} (${product.strength})`],
    };
  }
  if (s.glossy) {
    return {
      kind: 'Blister / Strip Aluminium–PVC',
      confidence: 'yakin',
      cues: ['Pantulan plastik PVC & foil aluminium mengilap', `Strip ${product.unit} sediaan padat`],
    };
  }
  return {
    kind: 'Dus + Blister / Strip',
    confidence: 'yakin',
    cues: ['Kotak karton sekunder cetak + strip sediaan padat', `Teks ${product.name} (${product.active})`],
  };
}
