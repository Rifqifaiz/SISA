export type Compartment = 'A' | 'B' | 'C';

export type RiskLevel = 'Tinggi' | 'Sedang' | 'Rendah' | 'Non-B3';

export type DisposalReason =
  | 'Sudah sembuh'
  | 'Efek samping'
  | 'Lupa minum'
  | 'Diganti dokter'
  | 'Kedaluwarsa'
  | 'Lainnya';

export const DISPOSAL_REASONS: DisposalReason[] = [
  'Sudah sembuh',
  'Efek samping',
  'Lupa minum',
  'Diganti dokter',
  'Kedaluwarsa',
  'Lainnya',
];

export interface CompartmentMeta {
  id: Compartment;
  name: string;
  shortName: string;
  description: string;
  examples: string[];
  color: string;
  softBg: string;
  routeLabel: string;
}

export const COMPARTMENTS: Record<Compartment, CompartmentMeta> = {
  A: {
    id: 'A',
    name: 'Kompartemen A · Risiko Tinggi',
    shortName: 'Antibiotik, hormon, sitotoksik',
    description: 'Antibiotik, hormon, dan obat sitotoksik yang harus dipisahkan agar tidak mencemari lingkungan.',
    examples: ['Amoksisilin', 'Siprofloksasin', 'Pil KB', 'Obat kanker'],
    color: '#C2544B',
    softBg: '#FDECEC',
    routeLabel: 'Pengelola limbah B3 berizin (B3 khusus)',
  },
  B: {
    id: 'B',
    name: 'Kompartemen B · Obat Lain',
    shortName: 'Obat lain',
    description: 'Obat bebas, obat keras non-antibiotik, suplemen, dan sediaan topikal/salep.',
    examples: ['Parasetamol', 'Obat flu', 'Vitamin', 'Salep'],
    color: '#16697A',
    softBg: '#E6F3F6',
    routeLabel: 'Pengelola limbah B3 berizin (B3 umum)',
  },
  C: {
    id: 'C',
    name: 'Kompartemen C · Kemasan Sekunder',
    shortName: 'Dus dan brosur',
    description: 'Kemasan luar berbahan kertas/karton bebas sisa obat untuk didaur ulang, bukan dibakar sebagai B3.',
    examples: ['Dus obat', 'Brosur informasi', 'Karton luar'],
    color: '#3D9A5B',
    softBg: '#E9F6EE',
    routeLabel: 'Pendaur ulang kertas / bank sampah mitra',
  },
};

export interface DropboxPoint {
  code: string;
  name: string;
  type: 'apotek' | 'kampus';
  kecamatan: string;
  city: 'Depok' | 'Jakarta Selatan';
  cluster: string;
  address: string;
  landmark: string;
  dropboxSpot: string;
  hours: string;
  openHour: number;
  closeHour: number;
  distanceKm: number;
  lat: number;
  lng: number;
  kitType: 'Retrofit' | 'Dropbox Baru';
}

export interface WargaAccount {
  name: string;
  email: string;
  loggedInAt: string;
}

/** Draf hasil deteksi kamera Web Warga yang diteruskan otomatis ke form Mode Berpoin. */
export interface ScanClaimDraft {
  photoUrl: string;
  photoLabel: string;
  drugName: string;
  activeIngredient: string;
  atcCode: string;
  risk: RiskLevel;
  compartment: Compartment;
}

export interface LokasiSession {
  staffName: string;
  pointCode: string;
  pinCode: string;
  loggedInAt: string;
}

export interface KonsolSession {
  role: 'verifikator' | 'regulator';
  name: string;
  email: string;
  organization: string;
  loggedInAt: string;
}

export interface PbfSession {
  apjName: string;
  email: string;
  companyName: string;
  contractCode: string;
  loggedInAt: string;
}

export type ClaimStatus = 'menunggu' | 'disetujui' | 'ditolak';

export interface PointClaim {
  id: string;
  accountEmail: string;
  accountName: string;
  pointCode: string;
  pointName: string;
  kecamatan: string;
  compartment: Compartment;
  reason?: DisposalReason;
  photoUrl: string;
  photoLabel: string;
  /** Hasil bantuan AI OCR simulasi */
  aiDetectedDrug: string;
  aiActiveIngredient: string;
  atcCode: string;
  riskLevel: RiskLevel;
  recommendedCompartment: Compartment;
  pointCodeVisible: boolean;
  weeklyClaimCountAtSubmit: number;
  status: ClaimStatus;
  pointsAwarded: number;
  rejectionReason?: string;
  submittedAt: string;
  reviewedAt?: string;
  isUser?: boolean;
}

export interface VoucherCatalogItem {
  id: string;
  title: string;
  partner: string;
  category: 'Kantin Kampus' | 'Koperasi Kampus' | 'Apotek Mitra (OTC)';
  description: string;
  cost: number;
  note: string;
}

export interface RedeemedVoucher {
  id: string;
  code: string;
  voucherId: string;
  title: string;
  partner: string;
  cost: number;
  accountEmail: string;
  redeemedAt: string;
}

export type BagStage = 'siap_jemput' | 'dijemput' | 'selesai';
export type ReconcileStatus = 'menunggu' | 'cocok' | 'selisih';

export interface SealedBag {
  id: string;
  sealNumber: string;
  pointCode: string;
  pointName: string;
  kecamatan: string;
  cluster: string;
  compartment: Compartment;
  locationWeightKg: number;
  reweighKg: number | null;
  sealedAt: string;
  durationSeconds: number;
  stage: BagStage;
  handlerName: string;
  handoverAt?: string;
  signatureDataUrl?: string;
  manifestCode?: string;
  destructionCertNo?: string;
  isUser?: boolean;
}

export interface MilkRunCluster {
  id: string;
  name: string;
  readyPointsCount: number;
  vendorName: string;
  status: 'siap' | 'terjadwal' | 'selesai';
  scheduledDate?: string;
  manifestCode?: string;
}

export interface LivingLabAudit {
  id: string;
  weekLabel: string;
  pointName: string;
  date: string;
  correctItems: number;
  wrongItems: number;
  accuracyPct: number;
  notes?: string;
}

export interface PbfContractTier {
  id: 'pilot' | 'cabang' | 'regional';
  name: string;
  pointsCount: number;
  pharmacyCount: number;
  campusCount: number;
  periodLabel: string;
  annualQuotaPerPointKg: number;
  priceLabel: string;
  activationLabel: string;
}

export interface PbfBranchComparison {
  branch: string;
  packageName: string;
  activePoints: number;
  quarterlyKg: number;
  matchRatePct: number;
  maturitasStatus: 'Siap Audit' | 'Proses Verifikasi';
}
