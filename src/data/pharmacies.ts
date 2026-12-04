import type { Region } from '../types';

/** Semua nama apotek dan alamat di bawah ini FIKTIF (simulasi). */
export const OWN_PHARMACY = {
  id: 'APT-DPK-014',
  name: 'Apotek Sehat Margonda',
  city: 'Depok',
  region: 'Depok' as Region,
  kecamatan: 'Beji',
  pharmacist: 'apt. Nadia Rahma, S.Farm.',
  pharmacistShort: 'apt. Nadia',
  address: 'Jl. Margonda Raya (alamat simulasi), Beji, Depok',
};

export const KECAMATAN: Record<Region, string[]> = {
  Depok: ['Beji', 'Pancoran Mas', 'Sukmajaya', 'Cimanggis', 'Cinere', 'Limo', 'Tapos', 'Sawangan', 'Bojongsari', 'Cilodong'],
  'Jakarta Selatan': ['Kebayoran Baru', 'Tebet', 'Pasar Minggu', 'Jagakarsa', 'Cilandak', 'Mampang Prapatan', 'Pancoran', 'Setiabudi', 'Pesanggrahan', 'Kebayoran Lama'],
  'Jakarta Timur': ['Duren Sawit', 'Jatinegara', 'Cakung', 'Kramat Jati', 'Makasar', 'Pasar Rebo', 'Ciracas', 'Matraman', 'Pulo Gadung', 'Cipayung'],
  Bogor: ['Bogor Tengah', 'Bogor Utara', 'Bogor Selatan', 'Bogor Barat', 'Bogor Timur', 'Tanah Sareal'],
};

export interface SeedPharmacy {
  id: string;
  name: string;
  region: Region;
  kecamatan: string;
}

export const SEED_PHARMACIES: SeedPharmacy[] = [
  { id: OWN_PHARMACY.id, name: OWN_PHARMACY.name, region: 'Depok', kecamatan: 'Beji' },
  { id: 'APT-DPK-021', name: 'Apotek Tirta Beji', region: 'Depok', kecamatan: 'Beji' },
  { id: 'APT-DPK-033', name: 'Apotek Nusa Sukmajaya', region: 'Depok', kecamatan: 'Sukmajaya' },
  { id: 'APT-DPK-040', name: 'Apotek Cimanggis Sejahtera', region: 'Depok', kecamatan: 'Cimanggis' },
  { id: 'APT-DPK-052', name: 'Apotek Sawangan Asri', region: 'Depok', kecamatan: 'Sawangan' },
  { id: 'APT-DPK-061', name: 'Apotek Pancoran Mas Medika', region: 'Depok', kecamatan: 'Pancoran Mas' },
  { id: 'APT-JKS-008', name: 'Apotek Lenteng Agung Sehat', region: 'Jakarta Selatan', kecamatan: 'Jagakarsa' },
  { id: 'APT-JKS-017', name: 'Apotek Tebet Raya', region: 'Jakarta Selatan', kecamatan: 'Tebet' },
  { id: 'APT-JKS-026', name: 'Apotek Pasar Minggu Farma', region: 'Jakarta Selatan', kecamatan: 'Pasar Minggu' },
  { id: 'APT-JKS-031', name: 'Apotek Cilandak Prima', region: 'Jakarta Selatan', kecamatan: 'Cilandak' },
  { id: 'APT-JKT-004', name: 'Apotek Duren Sawit Medika', region: 'Jakarta Timur', kecamatan: 'Duren Sawit' },
  { id: 'APT-JKT-012', name: 'Apotek Jatinegara Utama', region: 'Jakarta Timur', kecamatan: 'Jatinegara' },
  { id: 'APT-JKT-019', name: 'Apotek Kramat Jati Sehat', region: 'Jakarta Timur', kecamatan: 'Kramat Jati' },
  { id: 'APT-JKT-027', name: 'Apotek Cakung Farma', region: 'Jakarta Timur', kecamatan: 'Cakung' },
  { id: 'APT-BGR-003', name: 'Apotek Pajajaran Sehat', region: 'Bogor', kecamatan: 'Bogor Tengah' },
  { id: 'APT-BGR-011', name: 'Apotek Tanah Sareal Medika', region: 'Bogor', kecamatan: 'Tanah Sareal' },
  { id: 'APT-BGR-018', name: 'Apotek Bogor Barat Farma', region: 'Bogor', kecamatan: 'Bogor Barat' },
];

/** Titik pengembalian untuk warga (C2). Posisi x/y dalam persen pada ilustrasi peta. */
export interface ReturnPoint {
  id: string;
  name: string;
  area: string;
  distanceKm: number;
  hours: string;
  openHour: number;
  closeHour: number;
  x: number;
  y: number;
}

export const RETURN_POINTS: ReturnPoint[] = [
  { id: 'APT-DPK-014', name: 'Apotek Sehat Margonda', area: 'Beji, Depok', distanceKm: 0.6, hours: '07.00–22.00', openHour: 7, closeHour: 22, x: 56, y: 44 },
  { id: 'APT-DPK-021', name: 'Apotek Tirta Beji', area: 'Beji, Depok', distanceKm: 1.2, hours: '08.00–21.00', openHour: 8, closeHour: 21, x: 34, y: 30 },
  { id: 'APT-DPK-033', name: 'Apotek Nusa Sukmajaya', area: 'Sukmajaya, Depok', distanceKm: 3.4, hours: '24 jam', openHour: 0, closeHour: 24, x: 78, y: 66 },
  { id: 'APT-DPK-061', name: 'Apotek Pancoran Mas Medika', area: 'Pancoran Mas, Depok', distanceKm: 4.1, hours: '08.00–20.00', openHour: 8, closeHour: 20, x: 24, y: 72 },
  { id: 'APT-JKS-008', name: 'Apotek Lenteng Agung Sehat', area: 'Jagakarsa, Jakarta Selatan', distanceKm: 6.8, hours: '07.00–21.00', openHour: 7, closeHour: 21, x: 70, y: 14 },
];

export function isOpenNow(p: ReturnPoint, now = new Date()): boolean {
  const h = now.getHours() + now.getMinutes() / 60;
  return h >= p.openHour && h < p.closeHour;
}
