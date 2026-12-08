import jsQR from 'jsqr';
import type { Confidence } from '../components/ConfidenceField';
import { PRODUCTS, productById, type AiFieldKey, type Product, type SamplePhoto } from '../data/products';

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

export interface ScanResult {
  product: Product;
  glossy: boolean;
  values: Record<AiFieldKey, string>;
  confidence: Record<AiFieldKey, Confidence>;
  hints: Partial<Record<AiFieldKey, string>>;
  packaging: PackagingPrediction;
  ocrRawText?: string;
  detectedQrCode?: string;
  detectedQtyGiven?: number;
}

interface MedicineDictEntry {
  id: string;
  active: string;
  defaultName: string;
  defaultStrength: string;
  defaultForm: string;
  unit: string;
  atc: string;
  antibiotic: boolean;
  group: string;
  aliases: string[];
}

const MEDICINE_DICT: MedicineDictEntry[] = [
  // Antibiotik (J01 - Risiko Tinggi)
  {
    id: 'amoxa500',
    active: 'Amoksisilin',
    defaultName: 'Amoksisilin 500',
    defaultStrength: '500 mg',
    defaultForm: 'Kapsul',
    unit: 'kapsul',
    atc: 'J01CA04',
    antibiotic: true,
    group: 'Penisilin',
    aliases: ['amoxicillin', 'amoksisilin', 'amoxycillin', 'amoxsan', 'yusimox', 'kalmoxilin', 'hufanoxil', 'amoxa', 'kimoxil', 'topcillin'],
  },
  {
    id: 'ext-ampicillin',
    active: 'Ampisilin',
    defaultName: 'Ampisilin 500',
    defaultStrength: '500 mg',
    defaultForm: 'Kaplet',
    unit: 'tablet',
    atc: 'J01CA01',
    antibiotic: true,
    group: 'Penisilin',
    aliases: ['ampicillin', 'ampisilin', 'sanpicillin', 'binotal'],
  },
  {
    id: 'ext-coamoxiclav',
    active: 'Amoksisilin-Klavulanat',
    defaultName: 'Co-Amoxiclav 625',
    defaultStrength: '625 mg',
    defaultForm: 'Kaplet',
    unit: 'tablet',
    atc: 'J01CR02',
    antibiotic: true,
    group: 'Penisilin + inhibitor beta-laktamase',
    aliases: ['clavulanate', 'klavulanat', 'co-amoxiclav', 'coamoxiclav', 'claneksi', 'clavamox', 'augmentin'],
  },
  {
    id: 'cefixa100',
    active: 'Sefiksim',
    defaultName: 'Sefiksim 100',
    defaultStrength: '100 mg',
    defaultForm: 'Kapsul',
    unit: 'kapsul',
    atc: 'J01DD08',
    antibiotic: true,
    group: 'Sefalosporin',
    aliases: ['cefixime', 'sefiksim', 'cefila', 'sporetik', 'helixim', 'cefixa', 'starcef'],
  },
  {
    id: 'ext-cefadroxil',
    active: 'Sefadroksil',
    defaultName: 'Sefadroksil 500',
    defaultStrength: '500 mg',
    defaultForm: 'Kapsul',
    unit: 'kapsul',
    atc: 'J01DB05',
    antibiotic: true,
    group: 'Sefalosporin',
    aliases: ['cefadroxil', 'sefadroksil', 'cefat', 'lapicef', 'staforin'],
  },
  {
    id: 'ciproxa500',
    active: 'Siprofloksasin',
    defaultName: 'Siprofloksasin 500',
    defaultStrength: '500 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'J01MA02',
    antibiotic: true,
    group: 'Fluorokuinolon',
    aliases: ['ciprofloxacin', 'siprofloksasin', 'baquinor', 'ciproxa', 'tequinol', 'interflox'],
  },
  {
    id: 'ext-levofloxacin',
    active: 'Levofloksasin',
    defaultName: 'Levofloksasin 500',
    defaultStrength: '500 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'J01MA12',
    antibiotic: true,
    group: 'Fluorokuinolon',
    aliases: ['levofloxacin', 'levofloksasin', 'cravit', 'levocin'],
  },
  {
    id: 'azitra500',
    active: 'Azitromisin',
    defaultName: 'Azitromisin 500',
    defaultStrength: '500 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'J01FA10',
    antibiotic: true,
    group: 'Makrolida',
    aliases: ['azithromycin', 'azitromisin', 'zithromax', 'azitra', 'azomax', 'zibramax'],
  },
  {
    id: 'ext-erythromycin',
    active: 'Eritromisin',
    defaultName: 'Eritromisin 500',
    defaultStrength: '500 mg',
    defaultForm: 'Kapsul',
    unit: 'kapsul',
    atc: 'J01FA01',
    antibiotic: true,
    group: 'Makrolida',
    aliases: ['erythromycin', 'eritromisin', 'erythrocin', 'erymed'],
  },
  {
    id: 'ext-clindamycin',
    active: 'Klindamisin',
    defaultName: 'Klindamisin 300',
    defaultStrength: '300 mg',
    defaultForm: 'Kapsul',
    unit: 'kapsul',
    atc: 'J01FF01',
    antibiotic: true,
    group: 'Linkosamid',
    aliases: ['clindamycin', 'klindamisin', 'clinmas', 'prolic'],
  },
  {
    id: 'metrona500',
    active: 'Metronidazol',
    defaultName: 'Metronidazol 500',
    defaultStrength: '500 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'J01XD01',
    antibiotic: true,
    group: 'Nitroimidazol',
    aliases: ['metronidazole', 'metronidazol', 'flagyl', 'trichodazol', 'metrona', 'grafazol'],
  },
  {
    id: 'ext-cotrimoxazole',
    active: 'Kotrimoksazol',
    defaultName: 'Kotrimoksazol 480',
    defaultStrength: '480 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'J01EE01',
    antibiotic: true,
    group: 'Sulfonamid & trimetoprim',
    aliases: ['cotrimoxazole', 'kotrimoksazol', 'trimethoprim', 'sulfamethoxazole', 'sanprima', 'primadex'],
  },
  {
    id: 'ext-doxycycline',
    active: 'Doksisiklin',
    defaultName: 'Doksisiklin 100',
    defaultStrength: '100 mg',
    defaultForm: 'Kapsul',
    unit: 'kapsul',
    atc: 'J01AA02',
    antibiotic: true,
    group: 'Tetrasiklin',
    aliases: ['doxycycline', 'doksisiklin', 'siclidon', 'interdoxin'],
  },
  {
    id: 'ext-chloramphenicol',
    active: 'Kloramfenikol',
    defaultName: 'Kloramfenikol 250',
    defaultStrength: '250 mg',
    defaultForm: 'Kapsul',
    unit: 'kapsul',
    atc: 'J01BA01',
    antibiotic: true,
    group: 'Amfenikol',
    aliases: ['chloramphenicol', 'kloramfenikol', 'colsancetine', 'kalmicetine'],
  },

  // Kortikosteroid / Hormon (H02, D07 - Risiko Tinggi)
  {
    id: 'deksa05',
    active: 'Deksametason',
    defaultName: 'Deksametason 0,5',
    defaultStrength: '0,5 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'H02AB02',
    antibiotic: false,
    group: 'Kortikosteroid (hormon)',
    aliases: ['dexamethasone', 'deksametason', 'cortidex', 'dexaharsen', 'deksa', 'kalmethasone', 'indexon'],
  },
  {
    id: 'ext-methylpred',
    active: 'Metilprednisolon',
    defaultName: 'Metilprednisolon 4',
    defaultStrength: '4 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'H02AB04',
    antibiotic: false,
    group: 'Kortikosteroid (hormon)',
    aliases: ['methylprednisolone', 'metilprednisolon', 'medixon', 'lameson', 'hexilon', 'sanexon'],
  },
  {
    id: 'ext-prednisone',
    active: 'Prednison',
    defaultName: 'Prednison 5',
    defaultStrength: '5 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'H02AB07',
    antibiotic: false,
    group: 'Kortikosteroid (hormon)',
    aliases: ['prednisone', 'prednison', 'prednisolone'],
  },
  {
    id: 'ext-hydrocortisone',
    active: 'Hidrokortison',
    defaultName: 'Hidrokortison Krim',
    defaultStrength: '2,5%',
    defaultForm: 'Krim',
    unit: 'tube',
    atc: 'D07AA02',
    antibiotic: false,
    group: 'Kortikosteroid topikal',
    aliases: ['hydrocortisone', 'hidrokortison'],
  },
  {
    id: 'ext-betamethasone',
    active: 'Betametason',
    defaultName: 'Betametason Krim',
    defaultStrength: '0,1%',
    defaultForm: 'Krim',
    unit: 'tube',
    atc: 'D07AC01',
    antibiotic: false,
    group: 'Kortikosteroid topikal',
    aliases: ['betamethasone', 'betametason', 'betason', 'benoson'],
  },

  // AINS, Antihipertensi, Antidiabetes, Statin, PPI, Bronkodilator (Risiko Sedang)
  {
    id: 'ibufen400',
    active: 'Ibuprofen',
    defaultName: 'Ibuprofen 400',
    defaultStrength: '400 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'M01AE01',
    antibiotic: false,
    group: 'AINS',
    aliases: ['ibuprofen', 'proris', 'bufect', 'dolofen', 'ibufen', 'farsifen'],
  },
  {
    id: 'mefena500',
    active: 'Asam mefenamat',
    defaultName: 'Asam Mefenamat 500',
    defaultStrength: '500 mg',
    defaultForm: 'Kaplet',
    unit: 'tablet',
    atc: 'M01AG01',
    antibiotic: false,
    group: 'AINS',
    aliases: ['asam mefenamat', 'mefenamic', 'mefinal', 'ponstan', 'lapistan', 'mefena', 'opistan', 'anastan'],
  },
  {
    id: 'ext-diclofenac',
    active: 'Natrium diklofenak',
    defaultName: 'Diklofenak 50',
    defaultStrength: '50 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'M01AB05',
    antibiotic: false,
    group: 'AINS',
    aliases: ['diclofenac', 'diklofenak', 'cataflam', 'voltaren', 'flamar', 'kaditic', 'voltadex'],
  },
  {
    id: 'ext-meloxicam',
    active: 'Meloksikam',
    defaultName: 'Meloksikam 15',
    defaultStrength: '15 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'M01AC06',
    antibiotic: false,
    group: 'AINS',
    aliases: ['meloxicam', 'meloksikam', 'movi-cox'],
  },
  {
    id: 'ext-allopurinol',
    active: 'Alopurinol',
    defaultName: 'Alopurinol 100',
    defaultStrength: '100 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'M04AA01',
    antibiotic: false,
    group: 'Obat antigout',
    aliases: ['allopurinol', 'alopurinol', 'zyloric', 'puricemia'],
  },
  {
    id: 'amlodi5',
    active: 'Amlodipin',
    defaultName: 'Amlodipin 5',
    defaultStrength: '5 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'C08CA01',
    antibiotic: false,
    group: 'Penghambat kanal kalsium',
    aliases: ['amlodipine', 'amlodipin', 'norvasc', 'divask', 'amlodi', 'tensivask'],
  },
  {
    id: 'ext-captopril',
    active: 'Kaptopril',
    defaultName: 'Kaptopril 25',
    defaultStrength: '25 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'C09AA01',
    antibiotic: false,
    group: 'ACE inhibitor',
    aliases: ['captopril', 'kaptopril', 'dexacap', 'farmoten'],
  },
  {
    id: 'ext-candesartan',
    active: 'Kandesartan',
    defaultName: 'Kandesartan 8',
    defaultStrength: '8 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'C09CA06',
    antibiotic: false,
    group: 'ARB antihipertensi',
    aliases: ['candesartan', 'kandesartan', 'blopress', 'candotens'],
  },
  {
    id: 'ext-simvastatin',
    active: 'Simvastatin',
    defaultName: 'Simvastatin 10',
    defaultStrength: '10 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'C10AA01',
    antibiotic: false,
    group: 'Statin',
    aliases: ['simvastatin', 'cholestat', 'selvim'],
  },
  {
    id: 'ext-atorvastatin',
    active: 'Atorvastatin',
    defaultName: 'Atorvastatin 20',
    defaultStrength: '20 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'C10AA05',
    antibiotic: false,
    group: 'Statin',
    aliases: ['atorvastatin', 'lipitor', 'stator'],
  },
  {
    id: 'metfo500',
    active: 'Metformin',
    defaultName: 'Metformin 500',
    defaultStrength: '500 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'A10BA02',
    antibiotic: false,
    group: 'Antidiabetes oral',
    aliases: ['metformin', 'glucophage', 'forbetes', 'metfo', 'diabemin'],
  },
  {
    id: 'ext-glimepiride',
    active: 'Glimepirid',
    defaultName: 'Glimepirid 2',
    defaultStrength: '2 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'A10BB12',
    antibiotic: false,
    group: 'Antidiabetes oral',
    aliases: ['glimepiride', 'glimepirid', 'amaryl', 'metrix'],
  },
  {
    id: 'ext-omeprazole',
    active: 'Omeprazol',
    defaultName: 'Omeprazol 20',
    defaultStrength: '20 mg',
    defaultForm: 'Kapsul',
    unit: 'kapsul',
    atc: 'A02BC01',
    antibiotic: false,
    group: 'Penghambat pompa proton',
    aliases: ['omeprazole', 'omeprazol', 'pumpitor', 'omz'],
  },
  {
    id: 'ext-lansoprazole',
    active: 'Lansoprazol',
    defaultName: 'Lansoprazol 30',
    defaultStrength: '30 mg',
    defaultForm: 'Kapsul',
    unit: 'kapsul',
    atc: 'A02BC03',
    antibiotic: false,
    group: 'Penghambat pompa proton',
    aliases: ['lansoprazole', 'lansoprazol', 'lancid', 'prosogan'],
  },
  {
    id: 'ext-salbutamol',
    active: 'Salbutamol',
    defaultName: 'Salbutamol 2',
    defaultStrength: '2 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'R03AC02',
    antibiotic: false,
    group: 'Bronkodilator',
    aliases: ['salbutamol', 'ventolin', 'lasal', 'salbuven'],
  },

  // Obat Bebas / Bebas Terbatas / Suplemen (Risiko Rendah)
  {
    id: 'parasa500',
    active: 'Parasetamol',
    defaultName: 'Parasetamol 500',
    defaultStrength: '500 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'N02BE01',
    antibiotic: false,
    group: 'Analgesik-antipiretik',
    aliases: ['paracetamol', 'parasetamol', 'acetaminophen', 'sanmol', 'panadol', 'biogesic', 'sumagesic', 'fasidol', 'pamol', 'dapyrin', 'parasa', 'bodrex'],
  },
  {
    id: 'vitac500',
    active: 'Vitamin C',
    defaultName: 'Vitamin C 500',
    defaultStrength: '500 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'A11GA01',
    antibiotic: false,
    group: 'Vitamin',
    aliases: ['vitamin c', 'ascorbic', 'askorbat', 'vitacimin', 'enervon', 'redoxon', 'ester-c', 'holisticare', 'vitac'],
  },
  {
    id: 'ext-vitb',
    active: 'Vitamin B Kompleks',
    defaultName: 'Vitamin B Kompleks',
    defaultStrength: '1 tablet',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'A11EA',
    antibiotic: false,
    group: 'Vitamin B kompleks',
    aliases: ['neurobion', 'mecobalamin', 'cyanocobalamin', 'thiamine', 'pyridoxine', 'sangobion', 'becom'],
  },
  {
    id: 'antasa',
    active: 'Antasida',
    defaultName: 'Antasida Doen',
    defaultStrength: '60 ml',
    defaultForm: 'Suspensi',
    unit: 'botol',
    atc: 'A02AD',
    antibiotic: false,
    group: 'Antasida',
    aliases: ['antasida', 'antacid', 'promag', 'mylanta', 'polysilane', 'magnesium hydroxide', 'aluminium hydroxide', 'hydrotalcite', 'simethicone', 'antasa'],
  },
  {
    id: 'ext-cetirizine',
    active: 'Setirizin',
    defaultName: 'Setirizin 10',
    defaultStrength: '10 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'R06AE07',
    antibiotic: false,
    group: 'Antihistamin',
    aliases: ['cetirizine', 'setirizin', 'incidal', 'ryvel', 'cerini', 'ohtirizine'],
  },
  {
    id: 'ext-loratadine',
    active: 'Loratadin',
    defaultName: 'Loratadin 10',
    defaultStrength: '10 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'R06AX13',
    antibiotic: false,
    group: 'Antihistamin',
    aliases: ['loratadine', 'loratadin', 'claritin', 'alloris'],
  },
  {
    id: 'ext-ctm',
    active: 'Klorfeniramin (CTM)',
    defaultName: 'CTM 4 mg',
    defaultStrength: '4 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'R06AB04',
    antibiotic: false,
    group: 'Antihistamin',
    aliases: ['chlorpheniramine', 'klorfeniramin', 'ctm', 'alleron'],
  },
  {
    id: 'ext-ambroxol',
    active: 'Ambroksol',
    defaultName: 'Ambroksol 30',
    defaultStrength: '30 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'R05CB06',
    antibiotic: false,
    group: 'Mukolitik',
    aliases: ['ambroxol', 'ambroksol', 'epexol', 'mucopect'],
  },
  {
    id: 'ext-cough',
    active: 'Obat Batuk Kombinasi',
    defaultName: 'Sirup Obat Batuk',
    defaultStrength: '60 ml',
    defaultForm: 'Sirup',
    unit: 'botol',
    atc: 'R05FA02',
    antibiotic: false,
    group: 'Obat batuk & pilek',
    aliases: ['dextromethorphan', 'guaifenesin', 'obh', 'komix', 'siladex', 'woods', 'actified', 'bisolvon'],
  },
  {
    id: 'ext-antidiarrhea',
    active: 'Attapulgit / Oralit',
    defaultName: 'Antidiare',
    defaultStrength: '600 mg',
    defaultForm: 'Tablet',
    unit: 'tablet',
    atc: 'A07BC04',
    antibiotic: false,
    group: 'Antidiare & elektrolit',
    aliases: ['oralit', 'attapulgite', 'attapulgit', 'diapet', 'diatabs', 'entrostrep', 'norit'],
  },
  {
    id: 'ext-antifungal',
    active: 'Mikonazol / Ketokonazol',
    defaultName: 'Krim Antijamur',
    defaultStrength: '2%',
    defaultForm: 'Krim',
    unit: 'tube',
    atc: 'D01AC02',
    antibiotic: false,
    group: 'Antijamur topikal',
    aliases: ['miconazole', 'mikonazol', 'ketoconazole', 'ketokonazol', 'daktarin', 'kalpanax', 'mycoral'],
  },
];

function dictEntryToProduct(entry: MedicineDictEntry, customForm?: string, customStrength?: string): Product {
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
  if (existing) {
    return {
      ...existing,
      form,
      unit,
      strength: customStrength || existing.strength,
    };
  }
  return {
    id: entry.id,
    name: entry.defaultName,
    active: entry.active,
    strength: customStrength || entry.defaultStrength,
    form,
    unit,
    atc: entry.atc,
    antibiotic: entry.antibiotic,
    group: entry.group,
    defaultFreq: 3,
    defaultDays: 5,
  };
}

function normalizeOcrToken(s: string): string {
  return s
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/5/g, 's')
    .replace(/[^a-z]/g, '');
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

interface MatchedMedicine {
  entry: MedicineDictEntry;
  matchedAlias: string;
  exact: boolean;
}

function matchMedicineInText(rawText: string): MatchedMedicine | null {
  const lower = rawText.toLowerCase();
  // 1. Direct substring match (longest alias wins to prefer specific compounds)
  let bestDirect: { entry: MedicineDictEntry; alias: string } | null = null;
  for (const entry of MEDICINE_DICT) {
    for (const alias of entry.aliases) {
      if (lower.includes(alias)) {
        if (!bestDirect || alias.length > bestDirect.alias.length) {
          bestDirect = { entry, alias };
        }
      }
    }
  }
  if (bestDirect) {
    return { entry: bestDirect.entry, matchedAlias: bestDirect.alias, exact: true };
  }

  // 2. Fuzzy token match for OCR character substitutions (e.g. AM0XICILL1N, PARACETAM0L)
  const rawTokens = rawText
    .split(/[^A-Za-z0-9]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 5);

  let bestFuzzy: { entry: MedicineDictEntry; alias: string; dist: number } | null = null;
  for (const tok of rawTokens) {
    const normTok = normalizeOcrToken(tok);
    if (normTok.length < 5) continue;
    for (const entry of MEDICINE_DICT) {
      for (const alias of entry.aliases) {
        const normAlias = normalizeOcrToken(alias);
        if (normAlias.length < 5) continue;
        const maxDist = normAlias.length >= 8 ? 2 : 1;
        const dist = editDistance(normTok, normAlias);
        if (dist <= maxDist && (!bestFuzzy || dist < bestFuzzy.dist || alias.length > bestFuzzy.alias.length)) {
          bestFuzzy = { entry, alias, dist };
        }
      }
    }
  }

  if (bestFuzzy) {
    return { entry: bestFuzzy.entry, matchedAlias: bestFuzzy.alias, exact: false };
  }
  return null;
}

/**
 * Mencocokkan produk/golongan ATC ketika apoteker mengedit kolom zat aktif atau nama dagang secara manual.
 */
export function resolveProductFromFields(active: string, name: string, form: string, fallback: Product): Product {
  const qActive = active.trim();
  const qName = name.trim();
  const hit = matchMedicineInText(`${qActive} ${qName}`);
  if (hit) {
    return dictEntryToProduct(hit.entry, form);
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
  aspectRatio: number; // width / height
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

  // Focus on central 80% region where user aims packaging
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

      // Hue calculation for amber glass detection
      if (d > 0.06 && s > 0.35 && v >= 0.12 && v <= 0.65 && max === r && g >= b) {
        const hue = 60 * ((g - b) / d);
        if (hue >= 14 && hue <= 46) amber++;
      }
    }
  }

  // Edge sharpness & periodic pocket grid transitions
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

  // Measure periodic brightness peaks across 5 scanlines (characteristic blister cavities)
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

  // Block uniformity for flat cardboard carton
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

  // Empty blister heuristic: very high metallic silver + high pocket irregularity/tears + almost no colored pills/print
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

function predictPackaging(
  visuals: VisualMetrics,
  rawText: string,
  detectedForm: string,
): PackagingPrediction {
  const lower = rawText.toLowerCase();
  const cues: string[] = [];

  const hasSyrupCue = /\b(sirup|syrup|suspensi|suspension|eliksir|drop|tetes|\d+\s*ml)\b/i.test(lower) || /sirup|suspensi/i.test(detectedForm);
  const hasCreamCue = /\b(krim|cream|salep|ointment|gel\b|topikal|\d+\s*(g|gr|gram)\b)/i.test(lower) || /krim|salep|gel/i.test(detectedForm);
  const hasSachetCue = /\b(sachet|saset|serbuk\s+effervescent|oralit|granul)\b/i.test(lower);
  const hasBoxCue = /\b(dus\b|box\b|isi\s+\d+\s*(strip|blister|amplop|botol)|het\s*rp|no\.?\s*reg|dkl\d|dbl\d|dtl\d|gkl\d|simpan\s+di\s+bawah|harus\s+dengan\s+resep)\b/i.test(lower);
  const hasBlisterCue = /\b(strip\b|blister\b|kapsul|capsule|tablet|kaplet|caplet|salut\s+selaput)\b/i.test(lower);
  const hasEmptyCue = /\b(kosong|empty)\b/i.test(lower);
  const hasBottleTabletCue = /\b(botol\s*@\s*\d+\s*(tablet|kapsul)|pot\s*@)\b/i.test(lower);

  if (hasSyrupCue || visuals.amberBottleRatio > 0.18) {
    if (hasSyrupCue) cues.push('Teks sediaan cair / satuan ml');
    if (visuals.amberBottleRatio > 0.18) cues.push('Warna botol amber gelap');
    if (visuals.specularGlareRatio > 0.03) cues.push('Pantulan permukaan botol');
    return {
      kind: 'Botol Sirup / Cairan',
      confidence: hasSyrupCue ? 'yakin' : 'periksa',
      cues: cues.length ? cues : ['Ciri visual botol cairan'],
    };
  }

  if (hasCreamCue) {
    cues.push('Teks sediaan topikal (krim/salep/gel)');
    return {
      kind: 'Tube Krim / Salep',
      confidence: 'yakin',
      cues,
    };
  }

  if (hasSachetCue) {
    cues.push('Teks sediaan sachet / serbuk');
    return {
      kind: 'Sachet / Strip Foil',
      confidence: 'yakin',
      cues,
    };
  }

  if (hasBottleTabletCue) {
    cues.push('Teks kemasan botol/pot berisi tablet');
    return {
      kind: 'Pot / Botol Tablet Plastik',
      confidence: 'yakin',
      cues,
    };
  }

  if (hasEmptyCue || (visuals.emptyPocketLikely && rawText.trim().length < 24)) {
    cues.push('Dominan foil metalik & cekungan kantong tanpa warna sediaan');
    return {
      kind: 'Blister Kosong (Tanpa Sisa Obat)',
      confidence: 'periksa',
      cues,
    };
  }

  // Distinguish printed box vs shiny aluminum-PVC blister vs box+blister
  const metallicScore =
    visuals.metallicSilverRatio * 1.8 +
    visuals.pocketGridScore * 0.7 +
    (visuals.specularGlareRatio > 0.025 ? 0.25 : 0);
  const boxScore =
    visuals.cardboardFlatRatio * 1.1 +
    (hasBoxCue ? 0.85 : 0);

  if (hasBoxCue && metallicScore > 0.72) {
    cues.push('Teks informasi dus luar (komposisi/registrasi)');
    cues.push('Kilap foil & pola kantong blister');
    return {
      kind: 'Dus + Blister / Strip',
      confidence: 'yakin',
      cues,
    };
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
    if (visuals.specularGlareRatio > 0.02) cues.push('Pantulan plastik PVC mengilap');
    if (hasBlisterCue) cues.push('Teks sediaan padat (tablet/kapsul/strip)');
    return {
      kind: 'Blister / Strip Aluminium–PVC',
      confidence: metallicScore >= 0.65 && (hasBlisterCue || rawText.trim().length >= 10) ? 'yakin' : 'periksa',
      cues: cues.length ? cues : ['Pola strip sediaan padat'],
    };
  }

  // Fallback when photo has little text and medium contrast
  cues.push('Ciri permukaan belum spesifik — mohon konfirmasi jenis kemasan');
  return {
    kind: visuals.cardboardFlatRatio >= 0.5 ? 'Dus Karton (Kemasan Sekunder)' : 'Blister / Strip Aluminium–PVC',
    confidence: 'periksa',
    cues,
  };
}

const MONTH_MAP: Record<string, string> = {
  jan: '01',
  januari: '01',
  feb: '02',
  februari: '02',
  mar: '03',
  maret: '03',
  apr: '04',
  april: '04',
  may: '05',
  mei: '05',
  jun: '06',
  juni: '06',
  jul: '07',
  juli: '07',
  aug: '08',
  agu: '08',
  agustus: '08',
  ags: '08',
  sep: '09',
  sept: '09',
  september: '09',
  oct: '10',
  okt: '10',
  oktober: '10',
  nov: '11',
  nop: '11',
  november: '11',
  dec: '12',
  des: '12',
  desember: '12',
};

function extractExpiry(text: string): { value: string; confident: boolean } | null {
  const cleaned = text.replace(/[|]/g, '/');

  // 1. Explicit EXP / ED prefix followed by MM/YYYY or MM/YY or MMM YYYY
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

  // 2. Standalone MM/YYYY (2020..2035) — take the latest year as expiry (since MFG date is earlier than EXP date)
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
  // Normalize common OCR zero mistakes right before mg/ml/mcg (e.g., 5OO mg -> 500 mg)
  const norm = text.replace(/(\d)[Oo]([Oo]?)\s*(mg|ml|mcg|g\b|%)/gi, (_, d, o2, u) => `${d}0${o2 ? '0' : ''} ${u}`);
  const ratio = norm.match(/\b(\d+(?:[.,]\d+)?\s*(?:mg|mcg|g)\s*\/\s*\d+\s*ml)\b/i);
  if (ratio) return ratio[1].replace(/\s+/g, ' ').replace('.', ',');

  const matches = [...norm.matchAll(/\b(\d{1,4}(?:[.,]\d{1,2})?)\s*(mg|mcg|ml|g\b|iu|%)/gi)];
  if (matches.length > 0) {
    // Prefer mg/mcg/% over ml if both exist on a syrup box, unless only ml is found
    const mgHit = matches.find((m) => /^(mg|mcg|g|iu|%)$/i.test(m[2])) ?? matches[0];
    return `${mgHit[1].replace('.', ',')}${mgHit[2] === '%' ? '%' : ` ${mgHit[2].toLowerCase()}`}`;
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
  if (/\bserbuk|sachet\b/i.test(text)) return 'Serbuk';
  return null;
}

function extractCandidateTradeName(rawText: string, matched: MatchedMedicine | null, strength: string | null): string | null {
  if (matched) {
    // If matched alias is a distinctive brand/generic word present in text, title-case it nicely
    const aliasCap = matched.matchedAlias
      .split(/\s+/)
      .map((w) => (w.length <= 3 && w.toUpperCase() === 'CTM' ? 'CTM' : w.charAt(0).toUpperCase() + w.slice(1)))
      .join(' ');
    const numOnly = strength?.match(/^\d+(?:,\d+)?/)?.[0];
    return numOnly && !aliasCap.includes(numOnly) ? `${aliasCap} ${numOnly}` : aliasCap;
  }

  // Otherwise pick the cleanest prominent uppercase/title line from OCR
  const stopWords = /^(KOMPOSISI|INDIKASI|ATURAN|DOSIS|PERINGATAN|SIMPAN|DIPRODUKSI|MANUFACTURED|BATCH|BETS|EXP|KEDALUWARSA|HARUS|DENGAN|RESEP|DOKTER|TABLET|KAPSUL|KAPLET|SIRUP|STRIP|BLISTER|NETTO|ISI|HET|NO|REG|DKL|DBL|DTL|GKL)$/i;
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/[^A-Za-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((l) => l.length >= 4 && l.length <= 32);

  for (const line of lines) {
    const words = line.split(' ').filter((w) => /[A-Za-z]{3,}/.test(w) && !stopWords.test(w));
    if (words.length >= 1 && words.length <= 4) {
      return words
        .slice(0, 2)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
    }
  }
  return null;
}

/** Decode QR / 2D barcode from an HTMLCanvasElement using native BarcodeDetector or jsQR fallback. */
export async function detectBarcodeFromCanvas(canvas: HTMLCanvasElement): Promise<string | null> {
  // 1. Native BarcodeDetector (supports DataMatrix, EAN-13, Code-128, QR on Chrome/Android/macOS)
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
      // Fall back to jsQR below
    }
  }

  // 2. jsQR fallback (works everywhere including iOS Safari & Firefox)
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const qr = jsQR(imgData.data, imgData.width, imgData.height, { inversionAttempts: 'attemptBoth' });
  return qr?.data?.trim() || null;
}

/** Parse a decoded barcode / SISA QR / BPOM GS1 2D string into a ScanResult. */
export function buildResultFromBarcodePayload(payload: string): ScanResult {
  // Case A: SISA CEGAH QR link (e.g. https://.../SISA/#/warga/SISA-7F3K?p=amoxa500&f=3&h=5&t=20261208)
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

  // Case B: BPOM 2D Barcode / GS1 DataMatrix / free-text QR on medicine packaging
  // GS1 Application Identifiers: (10) Batch, (17) YYMMDD Expiry, (90) NIE BPOM
  const gs1Exp = payload.match(/(?:\(17\)|\b17)(\d{2})(0[1-9]|1[0-2])(\d{2})/);
  const gs1Batch = payload.match(/(?:\(10\))([A-Z0-9-]{4,14})/i);
  const nieMatch = payload.match(/\b((?:DKL|DBL|DTL|GKL|DKI|SD|SI)\d{8,12}[A-Z0-9]*)\b/i);

  const medMatch = matchMedicineInText(payload);
  const form = extractForm(payload);
  const strength = extractStrength(payload);
  const expParsed = gs1Exp
    ? { value: `${gs1Exp[2]}/20${gs1Exp[1]}`, confident: true }
    : extractExpiry(payload);
  const batchParsed = gs1Batch
    ? { value: gs1Batch[1].toUpperCase(), confident: true }
    : extractBatch(payload);

  const prod = medMatch
    ? dictEntryToProduct(medMatch.entry, form ?? undefined, strength ?? undefined)
    : PRODUCTS[0];

  const cues = [`Data kode: ${payload.slice(0, 44)}${payload.length > 44 ? '…' : ''}`];
  if (nieMatch) cues.push(`NIE BPOM: ${nieMatch[1].toUpperCase()}`);

  return {
    product: prod,
    glossy: false,
    values: {
      name: medMatch ? extractCandidateTradeName(payload, medMatch, strength) ?? prod.name : '',
      active: medMatch ? prod.active : '',
      strength: strength ?? (medMatch ? prod.strength : ''),
      form: form ?? (medMatch ? prod.form : 'Tablet'),
      batch: batchParsed?.value ?? '',
      expiry: expParsed?.value ?? '',
    },
    confidence: {
      name: medMatch ? 'yakin' : 'periksa',
      active: medMatch ? 'yakin' : 'periksa',
      strength: strength || medMatch ? 'yakin' : 'periksa',
      form: form || medMatch ? 'yakin' : 'periksa',
      batch: batchParsed ? 'yakin' : 'periksa',
      expiry: expParsed ? 'yakin' : 'periksa',
    },
    hints: {
      ...(!medMatch
        ? {
            name: 'Barcode berupa nomor seri/GTIN tanpa nama obat — silakan ketik nama pada kemasan.',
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

function buildPreprocessedCanvas(img: HTMLImageElement | HTMLCanvasElement, highContrast = false): HTMLCanvasElement {
  const srcW = img.width;
  const srcH = img.height;
  const maxDim = 1280;
  const scale = Math.max(srcW, srcH) > maxDim ? maxDim / Math.max(srcW, srcH) : Math.max(srcW, srcH) < 520 ? 1.6 : 1;
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;

  // Percentile contrast stretch in grayscale so faded/metallic blister text becomes legible
  let minL = 255;
  let maxL = 0;
  for (let i = 0; i < d.length; i += 16) {
    const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    if (l < minL) minL = l;
    if (l > maxL) maxL = l;
  }
  const span = Math.max(40, maxL - minL);

  for (let i = 0; i < d.length; i += 4) {
    const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    let norm = ((l - minL) / span) * 255;
    if (highContrast) {
      // S-curve contrast boost for shiny foil strips
      const t = Math.max(0, Math.min(1, norm / 255));
      norm = (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)) * 255;
    }
    const v = Math.max(0, Math.min(255, Math.round(norm)));
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
  }
  ctx.putImageData(imageData, 0, 0);
  return canvas;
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
      return Tesseract.createWorker('eng', 1, {
        logger: (m) => {
          if (!latestProgressCb) return;
          if (m.status === 'recognizing text') {
            latestProgressCb('Membaca teks & angka pada kemasan…');
          } else if (m.status.includes('loading') || m.status.includes('initializing')) {
            latestProgressCb('Menyiapkan mesin pembaca optik (OCR)…');
          }
        },
      });
    })().catch((err) => {
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
}

async function runOcrWithTimeout(canvas: HTMLCanvasElement, onProgress?: (msg: string) => void): Promise<string> {
  const timeoutMs = 18000;
  const ocrJob = (async () => {
    const worker = await getOcrWorker(onProgress);
    const first = await worker.recognize(canvas);
    let combined = first.data.text ?? '';
    const alphaCount = combined.replace(/[^A-Za-z0-9]/g, '').length;
    if (alphaCount < 14) {
      onProgress?.('Meningkatkan kontras foil untuk membaca cetakan tipis…');
      const hcCanvas = buildPreprocessedCanvas(canvas, true);
      const second = await worker.recognize(hcCanvas);
      if (second.data.text) {
        combined = `${combined}\n${second.data.text}`;
      }
    }
    return combined.trim();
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
 * 2. Analisis fitur visual permukaan kemasan (foil blister, dus karton, botol amber, kilap PVC)
 * 3. Pembacaan teks OCR (Tesseract.js) + pencocokan kamus obat & golongan ATC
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

  // 1. Check if photo contains a readable QR / 2D Barcode first
  const barcodePayload = await detectBarcodeFromCanvas(rawColorCanvas);
  if (barcodePayload && /\/warga\/SISA-/i.test(barcodePayload)) {
    return buildResultFromBarcodePayload(barcodePayload);
  }

  // 2. Visual surface & geometry analysis on original color pixels
  const visuals = computeVisualMetrics(rawColorCanvas);

  // 3. OCR reading on contrast-normalized canvas
  onProgress?.('Membaca teks pada kemasan…');
  const ocrCanvas = buildPreprocessedCanvas(rawColorCanvas, false);
  const ocrText = await runOcrWithTimeout(ocrCanvas, onProgress);
  const combinedSearchText = [ocrText, barcodePayload ?? '', fileNameHint.replace(/[_.-]+/g, ' ')].filter(Boolean).join('\n');

  onProgress?.('Memprediksi jenis kemasan & mencocokkan zat aktif…');

  const medMatch = matchMedicineInText(combinedSearchText);
  const detectedStrength = extractStrength(ocrText);
  const detectedForm = extractForm(ocrText);
  const detectedExpiry = extractExpiry(ocrText);
  const detectedBatch = extractBatch(ocrText);
  const packaging = predictPackaging(visuals, ocrText, detectedForm ?? '');

  // Infer dosage form from predicted packaging when OCR didn't catch the form word
  const inferredForm =
    detectedForm ??
    (packaging.kind === 'Botol Sirup / Cairan'
      ? 'Sirup'
      : packaging.kind === 'Tube Krim / Salep'
        ? 'Krim'
        : packaging.kind === 'Sachet / Strip Foil'
          ? 'Serbuk'
          : medMatch?.entry.defaultForm ?? 'Tablet');

  const product = medMatch
    ? dictEntryToProduct(medMatch.entry, inferredForm, detectedStrength ?? undefined)
    : {
        ...PRODUCTS[10], // Default structure fallback (ParasetamolRendah) until pharmacist edits active ingredient
        id: 'scan-manual',
        name: extractCandidateTradeName(ocrText, null, detectedStrength) ?? '',
        active: '',
        strength: detectedStrength ?? '',
        form: inferredForm,
      };

  const tradeName = extractCandidateTradeName(ocrText, medMatch, detectedStrength) ?? (medMatch ? product.name : '');
  const glossy =
    packaging.kind === 'Blister / Strip Aluminium–PVC' ||
    packaging.kind === 'Blister Kosong (Tanpa Sisa Obat)' ||
    visuals.specularGlareRatio > 0.03;

  const values: Record<AiFieldKey, string> = {
    name: tradeName,
    active: medMatch ? product.active : '',
    strength: detectedStrength ?? (medMatch ? product.strength : ''),
    form: inferredForm,
    batch: detectedBatch?.value ?? '',
    expiry: detectedExpiry?.value ?? '',
  };

  const confidence: Record<AiFieldKey, Confidence> = {
    name: medMatch && medMatch.exact ? 'yakin' : 'periksa',
    active: medMatch && medMatch.exact ? 'yakin' : 'periksa',
    strength: detectedStrength ? 'yakin' : 'periksa',
    form: detectedForm || (medMatch && medMatch.exact) ? 'yakin' : 'periksa',
    batch: detectedBatch?.confident ? 'yakin' : 'periksa',
    expiry: detectedExpiry?.confident ? 'yakin' : 'periksa',
  };

  const hints: Partial<Record<AiFieldKey, string>> = {};
  if (confidence.name === 'periksa') {
    hints.name = tradeName
      ? 'Nama dagang terbaca sebagian — pastikan sesuai tulisan utama di kemasan.'
      : visuals.lowClarity
        ? 'Foto kurang tajam/terang sehingga nama dagang belum terbaca — ketik manual atau foto ulang lebih dekat.'
        : 'Nama dagang belum terbaca jelas — mohon ketik sesuai kemasan.';
  }
  if (confidence.active === 'periksa') {
    hints.active = medMatch
      ? `Terbaca mirip "${medMatch.entry.active}" — mohon pastikan ejaan zat aktif pada kemasan.`
      : 'Zat aktif belum terdeteksi dari teks foto — ketik zat aktif (mis. Amoksisilin, Parasetamol, Ibuprofen) agar golongan ATC terhitung tepat.';
  }
  if (confidence.strength === 'periksa') {
    hints.strength = values.strength
      ? 'Angka kekuatan diisi dari standar zat aktif — cocokkan kembali dengan mg/ml pada kemasan.'
      : 'Kekuatan dosis (mg/ml) belum terbaca — mohon isi dari cetakan kemasan.';
  }
  if (confidence.form === 'periksa') {
    hints.form = 'Bentuk sediaan diperkirakan dari jenis kemasan — periksa kembali (Tablet/Kapsul/Sirup/Krim).';
  }
  if (confidence.batch === 'periksa') {
    hints.batch = glossy
      ? 'Cetakan nomor bets timbul (emboss) pada blister/kemasan mengilap belum terbaca jelas — mohon cocokkan langsung.'
      : 'Nomor bets belum terdeteksi — periksa sisi samping dus atau tepi blister.';
  }
  if (confidence.expiry === 'periksa') {
    hints.expiry = values.expiry
      ? 'Tanggal terdeteksi tanpa label EXP eksplisit — pastikan ini tanggal kedaluwarsa (BB/TTTT), bukan tanggal produksi.'
      : glossy
        ? 'Pantulan pada permukaan mengilap menyamarkan tanggal kedaluwarsa — mohon isi format BB/TTTT (mis. 08/2027).'
        : 'Tanggal kedaluwarsa belum terbaca — mohon isi format BB/TTTT dari kemasan.';
  }

  return {
    product,
    glossy,
    values,
    confidence,
    hints,
    packaging,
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
