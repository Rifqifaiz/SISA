import { INDONESIAN_MEDICINES } from '../data/indonesianMedicines';
import { productById } from '../data/products';
import { KECAMATAN } from '../data/pharmacies';
import { REASONS, type Entry, type PilahEntry, type Reason, type Region } from '../types';
import { fmtDateShort, startOfDay } from './format';

export type RegionFilter = Region | 'Semua';

const DAY = 86400000;

const dictById = (id: string) => INDONESIAN_MEDICINES.find((m) => m.id === id);

export const isAntibioticEntry = (e: PilahEntry) =>
  productById(e.productId)?.antibiotic ??
  dictById(e.productId)?.antibiotic ??
  e.atc.toUpperCase().startsWith('J01');

export function filterEntries(entries: Entry[], region: RegionFilter, days: number, now = new Date()): Entry[] {
  const from = startOfDay(now).getTime() - (days - 1) * DAY;
  return entries.filter(
    (e) => new Date(e.date).getTime() >= from && (region === 'Semua' || e.region === region),
  );
}

export interface RouteWeights {
  b3High: number;
  b3General: number;
  recycle: number;
  olah: number;
}

export function routeWeights(entries: Entry[]): RouteWeights {
  const w: RouteWeights = { b3High: 0, b3General: 0, recycle: 0, olah: 0 };
  for (const e of entries) {
    if (e.pillar === 'PILAH') {
      if (e.container === 'B3_KHUSUS') w.b3High += e.primaryKg;
      else w.b3General += e.primaryKg;
      w.recycle += e.secondaryKg;
    } else if (e.pillar === 'OLAH') {
      w.olah += e.weightKg;
    }
  }
  return w;
}

export function kpis(entries: Entry[]) {
  let packages = 0;
  let antibiotics = 0;
  let qr = 0;
  for (const e of entries) {
    if (e.pillar === 'PILAH') {
      packages++;
      if (isAntibioticEntry(e)) antibiotics++;
    } else if (e.pillar === 'CEGAH') qr++;
  }
  const weights = routeWeights(entries);
  return { packages, antibiotics, qr, weights, blisterKg: weights.olah };
}

export function antibioticGroups(entries: Entry[]): { group: string; count: number }[] {
  const map = new Map<string, number>();
  for (const e of entries) {
    if (e.pillar !== 'PILAH' || !isAntibioticEntry(e)) continue;
    const g = productById(e.productId)?.group ?? dictById(e.productId)?.group ?? e.active;
    map.set(g, (map.get(g) ?? 0) + 1);
  }
  return [...map.entries()].map(([group, count]) => ({ group, count })).sort((a, b) => b.count - a.count);
}

export function reasonBreakdown(entries: Entry[]): { reason: Reason; count: number }[] {
  const map = new Map<Reason, number>(REASONS.map((r) => [r, 0]));
  for (const e of entries) if (e.pillar === 'PILAH') map.set(e.reason, (map.get(e.reason) ?? 0) + 1);
  return [...map.entries()].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count);
}

export interface WeekPoint extends RouteWeights {
  label: string;
  packages: number;
}

/** Seri mingguan dengan minggu penuh (7 hari) yang berakhir hari ini, agar minggu terakhir tidak tampak "anjlok". */
export function weeklySeries(entries: Entry[], weeks: number, now = new Date()): WeekPoint[] {
  const end = startOfDay(now).getTime() + DAY;
  const start = end - weeks * 7 * DAY;
  const points: WeekPoint[] = Array.from({ length: weeks }, (_, i) => ({
    label: fmtDateShort(new Date(start + i * 7 * DAY).toISOString()).replace(/\s\d{4}$/, ''),
    packages: 0,
    b3High: 0,
    b3General: 0,
    recycle: 0,
    olah: 0,
  }));
  for (const e of entries) {
    const idx = Math.floor((new Date(e.date).getTime() - start) / (7 * DAY));
    if (idx < 0 || idx >= weeks) continue;
    const pt = points[idx];
    if (e.pillar === 'PILAH') {
      pt.packages++;
      if (e.container === 'B3_KHUSUS') pt.b3High += e.primaryKg;
      else pt.b3General += e.primaryKg;
      pt.recycle += e.secondaryKg;
    } else if (e.pillar === 'OLAH') pt.olah += e.weightKg;
  }
  return points.map((p) => ({
    ...p,
    b3High: round2(p.b3High),
    b3General: round2(p.b3General),
    recycle: round2(p.recycle),
    olah: round2(p.olah),
  }));
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface KecCount {
  region: Region;
  kecamatan: string;
  count: number;
}

export function kecamatanCounts(entries: Entry[], region: RegionFilter): KecCount[] {
  const map = new Map<string, KecCount>();
  const regions = region === 'Semua' ? (Object.keys(KECAMATAN) as Region[]) : [region];
  for (const r of regions) for (const k of KECAMATAN[r]) map.set(`${r}|${k}`, { region: r, kecamatan: k, count: 0 });
  for (const e of entries) {
    if (e.pillar === 'OLAH') continue;
    const key = `${e.region}|${e.kecamatan}`;
    const cur = map.get(key);
    if (cur) cur.count++;
  }
  const list = [...map.values()];
  if (region === 'Semua') return list.sort((a, b) => b.count - a.count).slice(0, 12);
  return list;
}

export function todayStats(entries: Entry[], pharmacyId: string, now = new Date()) {
  const from = startOfDay(now).getTime();
  const today = entries.filter((e) => e.pharmacyId === pharmacyId && new Date(e.date).getTime() >= from);
  let packages = 0;
  let cegah = 0;
  for (const e of today) {
    if (e.pillar === 'PILAH') packages++;
    if (e.pillar === 'CEGAH') cegah++;
  }
  return { packages, cegah, weights: routeWeights(today) };
}

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCsv(entries: Entry[]): string {
  const header = [
    'id', 'pilar', 'tanggal', 'wilayah', 'kecamatan', 'apotek', 'zat_aktif', 'atc', 'risiko',
    'jenis_kemasan', 'jumlah_diterima_atau_diserahkan', 'sisa', 'alasan', 'kedaluwarsa', 'jalur', 'berat_kg', 'kode_qr',
  ];
  const rows = entries.map((e) => {
    if (e.pillar === 'PILAH') {
      return [e.id, e.pillar, e.date, e.region, e.kecamatan, e.pharmacyName, e.active, e.atc, e.risk,
        e.packagingType ?? '', e.qtyReceived ?? '', e.qtyLeft, e.reason, e.expired ? 'sudah' : 'belum',
        e.container === 'B3_KHUSUS' ? 'B3 risiko tinggi' : 'B3 umum', round2(e.primaryKg + e.secondaryKg), e.qrCode ?? ''];
    }
    if (e.pillar === 'CEGAH') {
      const prod = productById(e.productId);
      return [e.id, e.pillar, e.date, e.region, e.kecamatan, e.pharmacyName, prod?.active ?? '', prod?.atc ?? '', '',
        '', e.qtyGiven, '', '', '', '', '', e.code];
    }
    return [e.id, e.pillar, e.date, e.region, e.kecamatan, e.pharmacyName, 'Blister kosong', '', '',
      'Blister Kosong', e.sheets ?? '', '', '', '', 'OLAH', e.weightKg, ''];
  });
  return [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
}
