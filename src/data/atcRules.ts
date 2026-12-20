import type { Compartment, RiskLevel } from '../types';

export interface AtcRuleRow {
  activeIngredient: string;
  exampleTrade: string;
  atcCode: string;
  atcGroup: string;
  risk: RiskLevel;
  compartment: Compartment;
}

/**
 * Tabel aturan ATC yang dapat diaudit (19 baris contoh).
 * AI OCR hanya membantu membaca kemasan; keputusan pemilahan selalu mengikuti tabel ini.
 */
export const ATC_RULE_TABLE: AtcRuleRow[] = [
  { activeIngredient: 'Amoksisilin', exampleTrade: 'Amoxsan 500 mg / Amoxicillin', atcCode: 'J01CA04', atcGroup: 'Antibiotik · Penisilin', risk: 'Tinggi', compartment: 'A' },
  { activeIngredient: 'Siprofloksasin', exampleTrade: 'Ciprofloxacin 500 mg', atcCode: 'J01MA02', atcGroup: 'Antibiotik · Fluorokuinolon', risk: 'Tinggi', compartment: 'A' },
  { activeIngredient: 'Sefiksim', exampleTrade: 'Cefixime 100 mg', atcCode: 'J01DD08', atcGroup: 'Antibiotik · Sefalosporin', risk: 'Tinggi', compartment: 'A' },
  { activeIngredient: 'Azitromisin', exampleTrade: 'Azithromycin 500 mg', atcCode: 'J01FA10', atcGroup: 'Antibiotik · Makrolida', risk: 'Tinggi', compartment: 'A' },
  { activeIngredient: 'Metronidazol', exampleTrade: 'Metronidazole 500 mg', atcCode: 'J01XD01', atcGroup: 'Antibiotik · Nitroimidazol', risk: 'Tinggi', compartment: 'A' },
  { activeIngredient: 'Klindamisin', exampleTrade: 'Clindamycin 300 mg', atcCode: 'J01FF01', atcGroup: 'Antibiotik · Linkosamida', risk: 'Tinggi', compartment: 'A' },
  { activeIngredient: 'Levofloksasin', exampleTrade: 'Levofloxacin 500 mg', atcCode: 'J01MA12', atcGroup: 'Antibiotik · Fluorokuinolon', risk: 'Tinggi', compartment: 'A' },
  { activeIngredient: 'Levonorgestrel + Etinilestradiol', exampleTrade: 'Microgynon (Pil KB)', atcCode: 'G03AA07', atcGroup: 'Hormon kontrasepsi', risk: 'Tinggi', compartment: 'A' },
  { activeIngredient: 'Deksametason', exampleTrade: 'Dexamethasone 0,5 mg', atcCode: 'H02AB02', atcGroup: 'Hormon kortikosteroid', risk: 'Tinggi', compartment: 'A' },
  { activeIngredient: 'Metotreksat', exampleTrade: 'Methotrexate 2,5 mg', atcCode: 'L01BA01', atcGroup: 'Sitotoksik / antineoplastik', risk: 'Tinggi', compartment: 'A' },
  { activeIngredient: 'Siklofosfamid', exampleTrade: 'Cyclophosphamide 50 mg', atcCode: 'L01AA01', atcGroup: 'Sitotoksik / agen alkilasi', risk: 'Tinggi', compartment: 'A' },
  { activeIngredient: 'Parasetamol', exampleTrade: 'Sanmol / Panadol 500 mg', atcCode: 'N02BE01', atcGroup: 'Analgesik-antipiretik', risk: 'Rendah', compartment: 'B' },
  { activeIngredient: 'Ibuprofen', exampleTrade: 'Ibuprofen / Proris 400 mg', atcCode: 'M01AE01', atcGroup: 'Antiinflamasi (AINS)', risk: 'Sedang', compartment: 'B' },
  { activeIngredient: 'Asam mefenamat', exampleTrade: 'Mefinal / Ponstan 500 mg', atcCode: 'M01AG01', atcGroup: 'Antiinflamasi (AINS)', risk: 'Sedang', compartment: 'B' },
  { activeIngredient: 'Amlodipin', exampleTrade: 'Amlodipine 5 mg', atcCode: 'C08CA01', atcGroup: 'Antihipertensi', risk: 'Sedang', compartment: 'B' },
  { activeIngredient: 'Metformin', exampleTrade: 'Metformin 500 mg', atcCode: 'A10BA02', atcGroup: 'Antidiabetes oral', risk: 'Sedang', compartment: 'B' },
  { activeIngredient: 'Omeprazol', exampleTrade: 'Omeprazole 20 mg', atcCode: 'A02BC01', atcGroup: 'Penghambat pompa proton', risk: 'Sedang', compartment: 'B' },
  { activeIngredient: 'Setirizin', exampleTrade: 'Cetirizine 10 mg', atcCode: 'R06AE07', atcGroup: 'Antihistamin', risk: 'Rendah', compartment: 'B' },
  { activeIngredient: 'Asam askorbat (Vitamin C)', exampleTrade: 'Vitacimin / Enervon-C', atcCode: 'A11GA01', atcGroup: 'Vitamin & suplemen', risk: 'Rendah', compartment: 'B' },
  { activeIngredient: 'Dus karton & brosur kertas', exampleTrade: 'Kemasan sekunder tanpa obat', atcCode: 'NON-ATC', atcGroup: 'Kemasan sekunder non-B3', risk: 'Non-B3', compartment: 'C' },
];

export interface SampleMedicinePhoto {
  id: string;
  label: string;
  drugName: string;
  activeIngredient: string;
  atcCode: string;
  risk: RiskLevel;
  compartment: Compartment;
  imageUrl: string;
}

/** Foto contoh lokal (tersedia di public/medicines/) untuk simulasi Mode Berpoin tanpa kamera. */
export const SAMPLE_CLAIM_PHOTOS: SampleMedicinePhoto[] = [
  {
    id: 'sample-amox',
    label: 'Amoksisilin 500 mg (Antibiotik · Kompartemen A)',
    drugName: 'Amoxsan 500 mg',
    activeIngredient: 'Amoksisilin',
    atcCode: 'J01CA04',
    risk: 'Tinggi',
    compartment: 'A',
    imageUrl: './medicines/amoxsan.webp',
  },
  {
    id: 'sample-cipro',
    label: 'Siprofloksasin 500 mg (Antibiotik · Kompartemen A)',
    drugName: 'Ciprofloxacin 500 mg',
    activeIngredient: 'Siprofloksasin',
    atcCode: 'J01MA02',
    risk: 'Tinggi',
    compartment: 'A',
    imageUrl: './medicines/ciprofloxacin.webp',
  },
  {
    id: 'sample-kb',
    label: 'Microgynon Pil KB (Hormon · Kompartemen A)',
    drugName: 'Microgynon',
    activeIngredient: 'Levonorgestrel + Etinilestradiol',
    atcCode: 'G03AA07',
    risk: 'Tinggi',
    compartment: 'A',
    imageUrl: './medicines/microgynon.webp',
  },
  {
    id: 'sample-sanmol',
    label: 'Parasetamol 500 mg (Obat lain · Kompartemen B)',
    drugName: 'Sanmol 500 mg',
    activeIngredient: 'Parasetamol',
    atcCode: 'N02BE01',
    risk: 'Rendah',
    compartment: 'B',
    imageUrl: './medicines/sanmol.jpg',
  },
  {
    id: 'sample-mixagrip',
    label: 'Mixagrip Flu (Obat lain · Kompartemen B)',
    drugName: 'Mixagrip Flu',
    activeIngredient: 'Parasetamol + Dekongestan',
    atcCode: 'R05X',
    risk: 'Rendah',
    compartment: 'B',
    imageUrl: './medicines/mixagrip.webp',
  },
  {
    id: 'sample-vitacimin',
    label: 'Vitacimin 500 mg (Vitamin · Kompartemen B)',
    drugName: 'Vitacimin 500 mg',
    activeIngredient: 'Asam askorbat (Vitamin C)',
    atcCode: 'A11GA01',
    risk: 'Rendah',
    compartment: 'B',
    imageUrl: './medicines/vitacimin.webp',
  },
];

export function classifyByAtc(atcCode: string): { risk: RiskLevel; compartment: Compartment } {
  const code = atcCode.trim().toUpperCase();
  if (code === 'NON-ATC') return { risk: 'Non-B3', compartment: 'C' };
  if (['J01', 'G03', 'H02', 'L01'].some((p) => code.startsWith(p))) {
    return { risk: 'Tinggi', compartment: 'A' };
  }
  if (['M01', 'C08', 'C09', 'A10', 'A02BC'].some((p) => code.startsWith(p))) {
    return { risk: 'Sedang', compartment: 'B' };
  }
  return { risk: 'Rendah', compartment: 'B' };
}
