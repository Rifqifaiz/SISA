import { PRODUCTS, productById, type Product } from './products';
import { classifyAtc } from './rules';
import { KECAMATAN, OWN_PHARMACY, SEED_PHARMACIES } from './pharmacies';
import type { CegahEntry, Entry, OlahEntry, PilahEntry, Reason, Region } from '../types';

/** PRNG deterministik agar data simulasi sama setiap kali dibuka. */
export function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function weighted<T>(rng: () => number, items: [T, number][]): T {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let r = rng() * total;
  for (const [v, w] of items) {
    r -= w;
    if (r <= 0) return v;
  }
  return items[items.length - 1][0];
}

function pick<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function makeCode(rng: () => number = Math.random): string {
  let s = '';
  for (let i = 0; i < 4; i++) s += CODE_CHARS[Math.floor(rng() * CODE_CHARS.length)];
  return `SISA-${s}`;
}

const p = (id: string): Product => {
  const prod = productById(id);
  if (!prod) throw new Error(`Produk ${id} tidak ditemukan`);
  return prod;
};

const ANTIBIOTIC_WEIGHTS: [Product, number][] = [
  [p('amoxa500'), 40],
  [p('cefixa100'), 20],
  [p('ciproxa500'), 15],
  [p('azitra500'), 15],
  [p('metrona500'), 10],
];
const OTHER_WEIGHTS: [Product, number][] = [
  [p('parasa500'), 22],
  [p('ibufen400'), 14],
  [p('mefena500'), 14],
  [p('vitac500'), 12],
  [p('antasa'), 10],
  [p('amlodi5'), 10],
  [p('metfo500'), 10],
  [p('deksa05'), 8],
];
const REASONS_ANTIBIOTIC: [Reason, number][] = [
  ['Sudah sembuh', 45],
  ['Lupa', 18],
  ['Berlebih saat beli', 12],
  ['Diganti dokter', 10],
  ['Efek samping', 8],
  ['Lainnya', 7],
];
const REASONS_OTHER: [Reason, number][] = [
  ['Sudah sembuh', 35],
  ['Berlebih saat beli', 25],
  ['Lupa', 12],
  ['Diganti dokter', 10],
  ['Lainnya', 12],
  ['Efek samping', 6],
];
const REGION_WEIGHTS: [Region, number][] = [
  ['Depok', 42],
  ['Jakarta Selatan', 24],
  ['Jakarta Timur', 20],
  ['Bogor', 14],
];

const pad = (n: number) => String(n).padStart(2, '0');
const round = (n: number, d = 3) => Math.round(n * 10 ** d) / 10 ** d;

export function expiryIsPast(expiry: string, now: Date): boolean {
  const m = /^(\d{1,2})\/(\d{4})$/.exec(expiry.trim());
  if (!m) return false;
  const month = Number(m[1]);
  const year = Number(m[2]);
  const endOfMonth = new Date(year, month, 0, 23, 59, 59);
  return endOfMonth.getTime() < now.getTime();
}

export function estimatePrimaryKg(product: Product | undefined, qtyLeft: number): number {
  if (product?.form === 'Suspensi' || product?.form === 'Sirup' || product?.unit === 'botol') {
    return round(0.15 * Math.max(1, qtyLeft));
  }
  if (product?.unit === 'tube') return round(0.025 * Math.max(1, qtyLeft));
  if (product?.unit === 'sachet') return round(0.008 * Math.max(1, qtyLeft));
  return round(0.01 + Math.max(0, qtyLeft) * 0.0015);
}

export const SECONDARY_KG = 0.02;

function buildPilah(
  id: string,
  date: Date,
  product: Product,
  pharm: { id: string; name: string; region: Region },
  kecamatan: string,
  rng: () => number,
  now: Date,
  override?: Partial<Pick<PilahEntry, 'qtyReceived' | 'qtyLeft' | 'reason' | 'expiry'>>,
): PilahEntry {
  const cls = classifyAtc(product.atc);
  const reason = override?.reason ?? weighted(rng, product.antibiotic ? REASONS_ANTIBIOTIC : REASONS_OTHER);
  let qtyReceived: number | null;
  if (override && 'qtyReceived' in override) qtyReceived = override.qtyReceived ?? null;
  else if (product.antibiotic) qtyReceived = product.defaultFreq * product.defaultDays + pick(rng, [0, 0, 0, -1, 2, 3]);
  else qtyReceived = rng() < 0.75 ? pick(rng, [10, 10, 12, 20, 30]) : null;
  if (product.form === 'Suspensi') qtyReceived = 1;

  let qtyLeft: number;
  if (override?.qtyLeft !== undefined) qtyLeft = override.qtyLeft;
  else if (product.form === 'Suspensi') qtyLeft = 1;
  else {
    const base = qtyReceived ?? 10;
    const frac = reason === 'Sudah sembuh' || reason === 'Efek samping' ? 0.35 + rng() * 0.5 : 0.15 + rng() * 0.6;
    qtyLeft = Math.max(1, Math.min(base, Math.round(base * frac)));
  }

  const expMonthOffset = Math.floor(rng() * 42) - 18;
  const exp = new Date(now.getFullYear(), now.getMonth() + expMonthOffset, 1);
  const expiry = override?.expiry ?? `${pad(exp.getMonth() + 1)}/${exp.getFullYear()}`;
  const batch = `${product.name.slice(0, 3).toUpperCase()}${pad(exp.getFullYear() % 100)}${pad(1 + Math.floor(rng() * 12))}${String.fromCharCode(65 + Math.floor(rng() * 8))}`;

  return {
    id,
    pillar: 'PILAH',
    date: date.toISOString(),
    region: pharm.region,
    kecamatan,
    pharmacyId: pharm.id,
    pharmacyName: pharm.name,
    productId: product.id,
    name: product.name,
    active: product.active,
    strength: product.strength,
    form: product.form,
    batch,
    expiry,
    expired: expiryIsPast(expiry, now),
    atc: product.atc,
    risk: cls.risk,
    container: cls.container,
    qtyReceived,
    qtyLeft,
    reason,
    primaryKg: estimatePrimaryKg(product, qtyLeft),
    secondaryKg: rng() < 0.8 ? round(0.015 + rng() * 0.02) : 0,
  };
}

/**
 * ±300 entri simulasi selama 90 hari terakhir di 4 wilayah, ditambah beberapa
 * entri "hari ini" untuk Apotek Sehat Margonda agar beranda tidak kosong.
 */
export function generateSeed(now: Date): Entry[] {
  const rng = mulberry32(20260412);
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const entries: Entry[] = [];

  const pickDaysAgo = () =>
    rng() < 0.5 ? 1 + Math.floor(rng() * 89) : 1 + Math.floor(88 * (1 - Math.sqrt(rng())));
  const dateFor = (daysAgo: number) => {
    const d = new Date(startOfToday);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(8 + Math.floor(rng() * 13), Math.floor(rng() * 60), 0, 0);
    return d;
  };
  const pickPlace = () => {
    const region = weighted(rng, REGION_WEIGHTS);
    const pharm = pick(rng, SEED_PHARMACIES.filter((x) => x.region === region));
    const kecamatan = rng() < 0.55 ? pharm.kecamatan : pick(rng, KECAMATAN[region]);
    return { pharm, kecamatan };
  };

  // PILAH
  for (let i = 0; i < 250; i++) {
    const product = rng() < 0.15 ? weighted(rng, ANTIBIOTIC_WEIGHTS) : weighted(rng, OTHER_WEIGHTS);
    const { pharm, kecamatan } = pickPlace();
    entries.push(buildPilah(`seed-p-${i}`, dateFor(pickDaysAgo()), product, pharm, kecamatan, rng, now));
  }

  // CEGAH
  for (let i = 0; i < 45; i++) {
    const product = weighted(rng, ANTIBIOTIC_WEIGHTS);
    const { pharm, kecamatan } = pickPlace();
    const freq = product.defaultFreq;
    const days = product.defaultDays + pick(rng, [0, 0, 0, 2]);
    const needed = freq * days;
    const cegah: CegahEntry = {
      id: `seed-c-${i}`,
      pillar: 'CEGAH',
      date: dateFor(pickDaysAgo()).toISOString(),
      region: pharm.region,
      kecamatan,
      pharmacyId: pharm.id,
      pharmacyName: pharm.name,
      productId: product.id,
      qtyGiven: rng() < 0.9 ? needed : needed + pick(rng, [-2, 3, 5]),
      freq,
      days,
      code: makeCode(rng),
    };
    entries.push(cegah);
  }

  // OLAH
  for (let i = 0; i < 22; i++) {
    const { pharm, kecamatan } = pickPlace();
    const olah: OlahEntry = {
      id: `seed-o-${i}`,
      pillar: 'OLAH',
      date: dateFor(pickDaysAgo()).toISOString(),
      region: pharm.region,
      kecamatan,
      pharmacyId: pharm.id,
      pharmacyName: pharm.name,
      weightKg: Math.round((0.1 + rng() * 0.6) * 10) / 10,
      sheets: null,
      source: rng() < 0.6 ? 'Warga langsung' : 'Bank sampah',
    };
    entries.push(olah);
  }

  // Hari ini · Apotek Sehat Margonda
  const own = { id: OWN_PHARMACY.id, name: OWN_PHARMACY.name, region: OWN_PHARMACY.region };
  const todayAt = (minutesAgo: number, idx: number) =>
    new Date(Math.max(now.getTime() - minutesAgo * 60000, startOfToday.getTime() + (idx + 1) * 60000));

  const todayPilah: [string, number, Partial<Pick<PilahEntry, 'qtyReceived' | 'qtyLeft' | 'reason'>>, string][] = [
    ['parasa500', 22, { qtyReceived: 10, qtyLeft: 6, reason: 'Sudah sembuh' }, 'Beji'],
    ['amoxa500', 48, { qtyReceived: 15, qtyLeft: 9, reason: 'Sudah sembuh' }, 'Beji'],
    ['ibufen400', 86, { qtyReceived: 10, qtyLeft: 4, reason: 'Berlebih saat beli' }, 'Pancoran Mas'],
    ['vitac500', 131, { qtyReceived: 20, qtyLeft: 12, reason: 'Lupa' }, 'Beji'],
    ['amlodi5', 188, { qtyReceived: 30, qtyLeft: 10, reason: 'Diganti dokter' }, 'Sukmajaya'],
  ];
  todayPilah.forEach(([pid, mins, ov, kec], i) => {
    entries.push(buildPilah(`seed-tp-${i}`, todayAt(mins, i), p(pid), own, kec, rng, now, ov));
  });

  const todayCegah: [string, number, string][] = [
    ['amoxa500', 35, 'SISA-K2QD'],
    ['azitra500', 112, 'SISA-9MTR'],
  ];
  todayCegah.forEach(([pid, mins, code], i) => {
    const prod = p(pid);
    entries.push({
      id: `seed-tc-${i}`,
      pillar: 'CEGAH',
      date: todayAt(mins, 5 + i).toISOString(),
      region: own.region,
      kecamatan: 'Beji',
      pharmacyId: own.id,
      pharmacyName: own.name,
      productId: prod.id,
      qtyGiven: prod.defaultFreq * prod.defaultDays,
      freq: prod.defaultFreq,
      days: prod.defaultDays,
      code,
    });
  });

  entries.push({
    id: 'seed-to-0',
    pillar: 'OLAH',
    date: todayAt(150, 8).toISOString(),
    region: own.region,
    kecamatan: 'Beji',
    pharmacyId: own.id,
    pharmacyName: own.name,
    weightKg: 0.3,
    sheets: null,
    source: 'Bank sampah',
  });

  return entries;
}

export { PRODUCTS };
