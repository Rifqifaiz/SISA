import type { ContainerKey, Risk } from '../types';

/**
 * Tabel aturan klasifikasi deterministik berdasarkan prefiks ATC (BUKAN AI).
 * Dicocokkan dengan prefiks terpanjang.
 */
export interface AtcRule {
  prefixes: string[];
  risk: Risk;
  container: ContainerKey;
  category: string;
}

export const ATC_RULES: AtcRule[] = [
  { prefixes: ['J01', 'G03', 'H02', 'L01', 'D07'], risk: 'Tinggi', container: 'B3_KHUSUS', category: 'Antibiotik, hormon, sitotoksik' },
  { prefixes: ['M01', 'M04', 'C', 'A10', 'N05', 'N06', 'R03', 'A02BC', 'A02BA', 'A03', 'B01', 'J05', 'N02BB'], risk: 'Sedang', container: 'B3_UMUM', category: 'Obat keras lain' },
  { prefixes: ['N02BE', 'A11', 'A02', 'R05', 'R06', 'A07', 'D01', 'M02', 'S01'], risk: 'Rendah', container: 'B3_UMUM', category: 'Obat bebas / suplemen' },
];

export const ATC_LABELS: Record<string, string> = {
  J01: 'Antibakteri sistemik',
  J05: 'Antivirus sistemik',
  H02: 'Kortikosteroid sistemik',
  D07: 'Kortikosteroid topikal',
  G03: 'Hormon kelamin',
  L01: 'Antineoplastik (sitotoksik)',
  M01: 'Antiinflamasi dan antirematik',
  M02: 'Sediaan topikal nyeri otot/sendi',
  M04: 'Obat antigout',
  C07: 'Penghambat beta (beta-blocker)',
  C08: 'Penghambat kanal kalsium',
  C09: 'Penghambat sistem renin-angiotensin',
  C10: 'Penurun lipid / statin',
  A10: 'Obat diabetes',
  N02: 'Analgesik',
  N05: 'Psikoleptik',
  N06: 'Psikoanaleptik',
  A11: 'Vitamin & suplemen',
  A02: 'Obat gangguan asam lambung',
  A03: 'Obat gangguan saluran cerna',
  A07: 'Antidiare & elektrolit',
  B01: 'Antitrombotik',
  D01: 'Antijamur topikal',
  R03: 'Obat saluran napas obstruktif',
  R05: 'Obat batuk dan pilek',
  R06: 'Antihistamin sistemik',
  S01: 'Sediaan mata (oftalmologi)',
};

export interface Classification {
  risk: Risk;
  container: ContainerKey;
  category: string;
  matchedPrefix: string | null;
  atcLabel: string;
}

export function classifyAtc(atc: string): Classification {
  const code = atc.trim().toUpperCase();
  let best: { rule: AtcRule; prefix: string } | null = null;
  for (const rule of ATC_RULES) {
    for (const prefix of rule.prefixes) {
      if (code.startsWith(prefix) && (!best || prefix.length > best.prefix.length)) {
        best = { rule, prefix };
      }
    }
  }
  const atcLabel = ATC_LABELS[code.slice(0, 3)] ?? 'Golongan lain';
  if (!best) {
    return {
      risk: 'Sedang',
      container: 'B3_UMUM',
      category: 'Tidak ada di tabel · periksa manual',
      matchedPrefix: null,
      atcLabel,
    };
  }
  return {
    risk: best.rule.risk,
    container: best.rule.container,
    category: best.rule.category,
    matchedPrefix: best.prefix,
    atcLabel,
  };
}

export const CONTAINERS: Record<ContainerKey, { title: string; detail: string; full: string }> = {
  B3_KHUSUS: {
    title: 'Wadah B3 Khusus',
    detail: 'Antibiotik/Hormon/Sitotoksik',
    full: 'Masukkan ke Wadah B3 Khusus: Antibiotik/Hormon/Sitotoksik',
  },
  B3_UMUM: {
    title: 'Wadah B3 Obat Umum',
    detail: 'Obat keras lain, obat bebas, suplemen',
    full: 'Masukkan ke Wadah B3 Obat Umum',
  },
};

export const PACKAGING_RULES = [
  { item: 'Narkotika & Psikotropika (khusus)', route: 'Dipisah · pemusnahan khusus' },
  { item: 'Kemasan sekunder (dus, brosur)', route: 'Wadah Daur Ulang' },
  { item: 'Kemasan primer (blister, botol) berisi obat', route: 'Ikut wadah B3' },
  { item: 'Blister kosong rumah tangga', route: 'Jalur OLAH' },
];

export const RULES_NOTE =
  'Klasifikasi memakai tabel aturan yang dapat diaudit. Tabel ini contoh untuk prototipe dan perlu divalidasi apoteker.';
