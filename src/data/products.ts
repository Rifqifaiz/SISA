/**
 * Katalog produk simulasi. Semua nama dagang FIKTIF (bukan merek asli).
 * Risiko tidak disimpan di sini: dihitung dari prefiks ATC lewat rules.ts.
 */
export interface Product {
  id: string;
  name: string;
  active: string;
  strength: string;
  form: string;
  /** satuan hitung: kapsul, tablet, botol */
  unit: string;
  atc: string;
  antibiotic: boolean;
  /** golongan farmakologi singkat */
  group: string;
  defaultFreq: number;
  defaultDays: number;
}

export const PRODUCTS: Product[] = [
  { id: 'amoxa500', name: 'Amoxa 500', active: 'Amoksisilin', strength: '500 mg', form: 'Kapsul', unit: 'kapsul', atc: 'J01CA04', antibiotic: true, group: 'Penisilin', defaultFreq: 3, defaultDays: 5 },
  { id: 'cefixa100', name: 'Cefixa 100', active: 'Sefiksim', strength: '100 mg', form: 'Kapsul', unit: 'kapsul', atc: 'J01DD08', antibiotic: true, group: 'Sefalosporin', defaultFreq: 2, defaultDays: 5 },
  { id: 'ciproxa500', name: 'Ciproxa 500', active: 'Siprofloksasin', strength: '500 mg', form: 'Tablet', unit: 'tablet', atc: 'J01MA02', antibiotic: true, group: 'Fluorokuinolon', defaultFreq: 2, defaultDays: 5 },
  { id: 'azitra500', name: 'Azitra 500', active: 'Azitromisin', strength: '500 mg', form: 'Tablet', unit: 'tablet', atc: 'J01FA10', antibiotic: true, group: 'Makrolida', defaultFreq: 1, defaultDays: 3 },
  { id: 'metrona500', name: 'Metrona 500', active: 'Metronidazol', strength: '500 mg', form: 'Tablet', unit: 'tablet', atc: 'J01XD01', antibiotic: true, group: 'Nitroimidazol', defaultFreq: 3, defaultDays: 7 },
  { id: 'deksa05', name: 'Deksa 0,5', active: 'Deksametason', strength: '0,5 mg', form: 'Tablet', unit: 'tablet', atc: 'H02AB02', antibiotic: false, group: 'Kortikosteroid (hormon)', defaultFreq: 3, defaultDays: 3 },
  { id: 'ibufen400', name: 'Ibufen 400', active: 'Ibuprofen', strength: '400 mg', form: 'Tablet', unit: 'tablet', atc: 'M01AE01', antibiotic: false, group: 'AINS', defaultFreq: 3, defaultDays: 3 },
  { id: 'mefena500', name: 'Mefena 500', active: 'Asam mefenamat', strength: '500 mg', form: 'Tablet', unit: 'tablet', atc: 'M01AG01', antibiotic: false, group: 'AINS', defaultFreq: 3, defaultDays: 3 },
  { id: 'amlodi5', name: 'Amlodi 5', active: 'Amlodipin', strength: '5 mg', form: 'Tablet', unit: 'tablet', atc: 'C08CA01', antibiotic: false, group: 'Penghambat kanal kalsium', defaultFreq: 1, defaultDays: 30 },
  { id: 'metfo500', name: 'Metfo 500', active: 'Metformin', strength: '500 mg', form: 'Tablet', unit: 'tablet', atc: 'A10BA02', antibiotic: false, group: 'Antidiabetes oral', defaultFreq: 2, defaultDays: 30 },
  { id: 'parasa500', name: 'Parasa 500', active: 'Parasetamol', strength: '500 mg', form: 'Tablet', unit: 'tablet', atc: 'N02BE01', antibiotic: false, group: 'Analgesik-antipiretik', defaultFreq: 3, defaultDays: 3 },
  { id: 'vitac500', name: 'VitaC 500', active: 'Vitamin C', strength: '500 mg', form: 'Tablet', unit: 'tablet', atc: 'A11GA01', antibiotic: false, group: 'Vitamin', defaultFreq: 1, defaultDays: 10 },
  { id: 'antasa', name: 'Antasa Sirup', active: 'Antasida', strength: '60 ml', form: 'Suspensi', unit: 'botol', atc: 'A02AD', antibiotic: false, group: 'Antasida', defaultFreq: 3, defaultDays: 3 },
];

export function productById(id: string | undefined): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export function productByActive(active: string): Product | undefined {
  const q = active.trim().toLowerCase();
  if (!q) return undefined;
  return PRODUCTS.find((p) => p.active.toLowerCase() === q);
}

/** Antibiotik di urutan atas (untuk CEGAH). */
export const PRODUCTS_ANTIBIOTIC_FIRST: Product[] = [
  ...PRODUCTS.filter((p) => p.antibiotic),
  ...PRODUCTS.filter((p) => !p.antibiotic),
];

export type AiFieldKey = 'name' | 'active' | 'strength' | 'form' | 'batch' | 'expiry';

export const AI_FIELD_LABELS: Record<AiFieldKey, string> = {
  name: 'Nama dagang',
  active: 'Zat aktif',
  strength: 'Kekuatan',
  form: 'Bentuk sediaan',
  batch: 'Nomor bets',
  expiry: 'Kedaluwarsa (BB/TTTT)',
};

/** Foto contoh untuk kamera simulasi PILAH. Kolom pada `uncertain` tampil kuning (Periksa). */
export interface SamplePhoto {
  id: string;
  productId: string;
  batch: string;
  expiry: string;
  glossy?: boolean;
  uncertain: Partial<Record<AiFieldKey, string>>;
}

export const SAMPLE_PHOTOS: SamplePhoto[] = [
  { id: 's-cefixa', productId: 'cefixa100', batch: 'CFX2407B', expiry: '08/2026', glossy: true, uncertain: { expiry: 'Pantulan cahaya pada blister mengilap. Cocokkan dengan cetakan di kemasan.' } },
  { id: 's-amoxa', productId: 'amoxa500', batch: 'AMX2311K', expiry: '11/2027', uncertain: {} },
  { id: 's-ibufen', productId: 'ibufen400', batch: 'IBF2402A', expiry: '02/2026', uncertain: { batch: 'Huruf cetak timbul kurang jelas.' } },
  { id: 's-parasa', productId: 'parasa500', batch: 'PRS2501C', expiry: '01/2028', uncertain: {} },
  { id: 's-metfo', productId: 'metfo500', batch: 'MTF2312D', expiry: '12/2026', uncertain: { strength: 'Angka terpotong di tepi foto.', expiry: 'Tinta tampak pudar.' } },
  { id: 's-deksa', productId: 'deksa05', batch: 'DKS2405E', expiry: '05/2026', glossy: true, uncertain: { strength: 'Tanda koma desimal kurang jelas.' } },
  { id: 's-ciproxa', productId: 'ciproxa500', batch: 'CPX2409F', expiry: '09/2027', uncertain: {} },
  { id: 's-antasa', productId: 'antasa', batch: 'ANT2406G', expiry: '06/2026', uncertain: { batch: 'Label botol melengkung.' } },
];
