import type { CegahEntry } from '../types';

const pad = (n: number) => String(n).padStart(2, '0');

export function toYmd(d: Date): string {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

export function fromYmd(s: string | null): Date | null {
  if (!s || !/^\d{8}$/.test(s)) return null;
  const d = new Date(Number(s.slice(0, 4)), Number(s.slice(4, 6)) - 1, Number(s.slice(6, 8)));
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * URL halaman warga yang ditanam di QR CEGAH. Obat, aturan pakai, lama terapi,
 * dan tanggal mulai ikut di URL agar HP warga (tanpa data lokal) tetap bisa
 * menampilkan pengingat yang benar. Tidak ada identitas pasien.
 */
export function wargaUrl(entry: Pick<CegahEntry, 'code' | 'productId' | 'freq' | 'days' | 'date'>): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#${wargaPath(entry)}`;
}

export function wargaPath(entry: Pick<CegahEntry, 'code' | 'productId' | 'freq' | 'days' | 'date'>): string {
  const t = toYmd(new Date(entry.date));
  return `/warga/${entry.code}?p=${entry.productId}&f=${entry.freq}&h=${entry.days}&t=${t}`;
}
