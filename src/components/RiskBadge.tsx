import { Shield, ShieldAlert, ShieldCheck, type LucideIcon } from 'lucide-react';
import type { Risk } from '../types';
import { cx } from '../lib/format';

const MAP: Record<Risk, { cls: string; Icon: LucideIcon }> = {
  Tinggi: { cls: 'bg-deep text-white', Icon: ShieldAlert },
  Sedang: { cls: 'bg-mid text-white', Icon: Shield },
  Rendah: { cls: 'bg-light text-deep', Icon: ShieldCheck },
};

/** Badge risiko: selalu label teks + ikon, tidak hanya warna. */
export function RiskBadge({ risk, size = 'sm', prefix = true }: { risk: Risk; size?: 'sm' | 'md'; prefix?: boolean }) {
  const { cls, Icon } = MAP[risk];
  return (
    <span
      className={cx(
        'inline-flex shrink-0 items-center gap-1 rounded-full font-medium tracking-[0.3px]',
        size === 'md' ? 'h-8 px-3 text-[13px]' : 'h-6 px-2 text-[12px]',
        cls,
      )}
    >
      <Icon size={size === 'md' ? 16 : 14} strokeWidth={2} aria-hidden />
      {prefix ? `Risiko ${risk}` : risk}
    </span>
  );
}
