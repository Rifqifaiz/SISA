export const cx = (...classes: (string | false | null | undefined)[]) =>
  classes.filter(Boolean).join(' ');

export const fmtNum = (n: number, max = 1) =>
  n.toLocaleString('id-ID', { maximumFractionDigits: max, minimumFractionDigits: 0 });

export const fmtKg = (n: number, digits = 1) =>
  `${n.toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits })} kg`;

export const fmtRupiah = (n: number) =>
  `Rp${Math.round(n).toLocaleString('id-ID')}`;

export const fmtDateShort = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

export const fmtDateLong = (d: Date) =>
  d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

export function parseDecimalInput(raw: string): number {
  const n = Number(raw.replace(',', '.').trim());
  return Number.isFinite(n) ? n : NaN;
}

export function formatStopwatch(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
