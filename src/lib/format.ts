export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export const fmtNum = (n: number, max = 2) =>
  n.toLocaleString('id-ID', { maximumFractionDigits: max, minimumFractionDigits: 0 });

export const fmtKg = (n: number, digits = 2) => `${fmtNum(n, digits)} kg`;

export const fmtDateLong = (d: Date) =>
  d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const fmtDateShort = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function daysBetween(a: Date, b: Date): number {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / 86400000);
}

export function dayLabel(iso: string, now = new Date()): string {
  const diff = daysBetween(new Date(iso), now);
  if (diff === 0) return 'Hari ini';
  if (diff === 1) return 'Kemarin';
  return new Date(iso).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function relativeTime(iso: string, now = new Date()): string {
  const mins = Math.round((now.getTime() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'baru saja';
  if (mins < 60) return `${mins} menit lalu`;
  const diff = daysBetween(new Date(iso), now);
  if (diff === 0) return `Hari ini, ${fmtTime(iso)}`;
  if (diff === 1) return `Kemarin, ${fmtTime(iso)}`;
  return `${fmtDateShort(iso)}, ${fmtTime(iso)}`;
}

export function greeting(now = new Date()): string {
  const h = now.getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export function parseDecimal(s: string): number {
  const n = Number(s.replace(',', '.').trim());
  return Number.isFinite(n) ? n : NaN;
}
