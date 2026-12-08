export type Risk = 'Tinggi' | 'Sedang' | 'Rendah';
export type Pillar = 'CEGAH' | 'PILAH' | 'OLAH';
export type Region = 'Depok' | 'Jakarta Selatan' | 'Jakarta Timur' | 'Bogor';
export type Reason =
  | 'Sudah sembuh'
  | 'Efek samping'
  | 'Lupa'
  | 'Diganti dokter'
  | 'Berlebih saat beli'
  | 'Lainnya';
export type ContainerKey = 'B3_KHUSUS' | 'B3_UMUM';
export type BlisterSource = 'Warga langsung' | 'Bank sampah';

export const REASONS: Reason[] = [
  'Sudah sembuh',
  'Efek samping',
  'Lupa',
  'Diganti dokter',
  'Berlebih saat beli',
  'Lainnya',
];

export const REGIONS: Region[] = ['Depok', 'Jakarta Selatan', 'Jakarta Timur', 'Bogor'];

interface BaseEntry {
  id: string;
  /** ISO string */
  date: string;
  region: Region;
  kecamatan: string;
  pharmacyId: string;
  pharmacyName: string;
  /** true bila dibuat pengguna selama demo (bukan data simulasi awal) */
  isUser?: boolean;
}

export interface CegahEntry extends BaseEntry {
  pillar: 'CEGAH';
  productId: string;
  qtyGiven: number;
  freq: number;
  days: number;
  code: string;
}

export interface PilahEntry extends BaseEntry {
  pillar: 'PILAH';
  productId: string;
  name: string;
  active: string;
  strength: string;
  form: string;
  batch: string;
  expiry: string;
  expired: boolean;
  atc: string;
  risk: Risk;
  container: ContainerKey;
  qtyReceived: number | null;
  qtyLeft: number;
  reason: Reason;
  primaryKg: number;
  secondaryKg: number;
  qrCode?: string;
  checkedFields?: number;
  packagingType?: string;
}

export interface OlahEntry extends BaseEntry {
  pillar: 'OLAH';
  weightKg: number;
  sheets: number | null;
  source: BlisterSource;
}

export type Entry = CegahEntry | PilahEntry | OlahEntry;

export interface PointToken {
  code: string;
  points: number;
  label: string;
  pillar: Pillar | 'EDUKASI' | 'MISI';
  date: string;
  entryId?: string;
}

export interface RedeemedVoucher {
  id: string;
  code: string;
  rewardId: string;
  title: string;
  category: 'Layanan Farmasi' | 'Bank Sampah' | 'Perlengkapan' | 'Dampak Lingkungan';
  partner: string;
  cost: number;
  date: string;
  used?: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
}
