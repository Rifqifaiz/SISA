import { useLocation, useParams } from 'react-router-dom';
import { Logo } from '../../components/Logo';
import { RoleSwitch } from '../../components/Screen';
import { productById, type Product } from '../../data/products';
import { daysBetween } from '../../lib/format';
import { fromYmd } from '../../lib/qr';
import { useSisa } from '../../store/SisaContext';

export interface WargaPlan {
  code: string;
  product: Product;
  freq: number;
  days: number;
  start: Date;
  known: boolean;
  dayIndex: number;
  total: number;
}

const clampInt = (v: string | null, min: number, max: number, fallback: number) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback;
};

/**
 * Resep untuk halaman warga: dari entri CEGAH lokal, lalu dari parameter URL QR,
 * lalu contoh (Amoksisilin 3×1, 5 hari) bila kode tidak dikenal.
 */
export function useWargaPlan(): WargaPlan {
  const { kode = 'SISA-CONTOH' } = useParams();
  const { search } = useLocation();
  const { findCegah } = useSisa();
  const code = kode.toUpperCase();
  const now = new Date();

  const local = findCegah(code);
  const q = new URLSearchParams(search);
  const urlProduct = productById(q.get('p') ?? undefined);

  let product: Product;
  let freq: number;
  let days: number;
  let start: Date;
  let known = true;

  if (local && productById(local.productId)) {
    product = productById(local.productId)!;
    freq = local.freq;
    days = local.days;
    start = new Date(local.date);
  } else if (urlProduct) {
    product = urlProduct;
    freq = clampInt(q.get('f'), 1, 6, urlProduct.defaultFreq);
    days = clampInt(q.get('h'), 1, 90, urlProduct.defaultDays);
    start = fromYmd(q.get('t')) ?? now;
    if (start.getTime() > now.getTime()) start = now;
  } else {
    product = productById('amoxa500')!;
    freq = 3;
    days = 5;
    start = now;
    known = false;
  }

  const dayIndex = Math.min(days, Math.max(1, daysBetween(start, now) + 1));
  return { code, product, freq, days, start, known, dayIndex, total: freq * days };
}

export function WargaHeader({ subtitle }: { subtitle: string }) {
  return (
    <header className="shrink-0 rounded-b-sheet bg-sisa-grad px-5 pb-5 pt-3 text-white">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Logo size={36} variant="glass" />
          <div>
            <p className="text-h2 font-bold leading-5 tracking-[1px]">SISA</p>
            <p className="text-[12px] leading-4 text-white/85">untuk Warga</p>
          </div>
        </div>
        <RoleSwitch tone="glass" />
      </div>
      <p className="mt-3 text-small text-white/85">{subtitle}</p>
    </header>
  );
}

export const DOSE_TIMES: Record<number, string[]> = {
  1: ['08.00'],
  2: ['08.00', '20.00'],
  3: ['06.00', '14.00', '22.00'],
  4: ['06.00', '12.00', '18.00', '24.00'],
  5: ['06.00', '10.00', '14.00', '18.00', '22.00'],
  6: ['06.00', '10.00', '14.00', '18.00', '22.00', '02.00'],
};
