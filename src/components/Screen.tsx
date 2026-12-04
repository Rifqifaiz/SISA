import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Users } from 'lucide-react';
import { DemoBanner } from './DemoBanner';
import { ApotekerNav, WargaNav } from './BottomNav';
import { cx } from '../lib/format';

interface ScreenProps {
  header?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  nav?: 'apoteker' | 'warga';
  overlay?: ReactNode;
  mainClassName?: string;
  /** Banner demo bisa dimatikan hanya untuk splash (splash punya teksnya sendiri). */
  banner?: boolean;
}

/** Kerangka setiap layar: banner demo, header, area gulir, footer aksi, navigasi bawah. */
export function Screen({ header, children, footer, nav, overlay, mainClassName, banner = true }: ScreenProps) {
  return (
    <div className="flex min-h-0 flex-1 animate-fade flex-col">
      {banner && <DemoBanner />}
      {header}
      <main className={cx('scroll-area min-h-0 flex-1 overflow-y-auto overflow-x-hidden', mainClassName)}>{children}</main>
      {footer && (
        <div className="shrink-0 border-t border-line bg-card px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
          {footer}
        </div>
      )}
      {nav === 'apoteker' && <ApotekerNav />}
      {nav === 'warga' && <WargaNav />}
      {overlay}
    </div>
  );
}

export function RoleSwitch({ tone = 'light' }: { tone?: 'light' | 'glass' }) {
  const nav = useNavigate();
  return (
    <button
      type="button"
      onClick={() => nav('/peran')}
      aria-label="Ganti peran"
      title="Ganti peran"
      className={cx(
        'grid h-11 w-11 shrink-0 place-items-center rounded-full transition duration-200',
        tone === 'glass'
          ? 'border border-white/[0.18] bg-white/[0.12] text-white active:bg-white/20'
          : 'text-ink-2 active:bg-tint',
      )}
    >
      <Users size={22} strokeWidth={2} />
    </button>
  );
}

interface HeaderProps {
  title: string;
  subtitle?: ReactNode;
  back?: string;
  chip?: ReactNode;
  right?: ReactNode;
  roleSwitch?: boolean;
  onBack?: () => void;
}

export function AppHeader({ title, subtitle, back, chip, right, roleSwitch = true, onBack }: HeaderProps) {
  const nav = useNavigate();
  const canBack = Boolean(back || onBack);
  return (
    <header className="flex min-h-[64px] shrink-0 items-center gap-1 border-b border-line bg-card px-2 py-2">
      {canBack ? (
        <button
          type="button"
          aria-label="Kembali"
          onClick={() => (onBack ? onBack() : back && nav(back))}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-deep transition active:bg-tint"
        >
          <ChevronLeft size={24} strokeWidth={2} />
        </button>
      ) : (
        <span className="w-3" />
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-h1 text-deep">{title}</h1>
        {(chip || subtitle) && (
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-small text-ink-2">
            {chip}
            {subtitle && <span>{subtitle}</span>}
          </div>
        )}
      </div>
      {right}
      {roleSwitch && <RoleSwitch />}
    </header>
  );
}

export function PillarChip({ pillar, tone = 'light' }: { pillar: 'CEGAH' | 'PILAH' | 'OLAH'; tone?: 'light' | 'glass' }) {
  return (
    <span
      className={cx(
        'inline-flex h-5 shrink-0 items-center rounded-full px-2 text-[11px] font-medium leading-4 tracking-[0.3px]',
        tone === 'glass' ? 'border border-white/[0.18] bg-white/[0.12] text-white' : 'bg-tint text-mid',
      )}
    >
      {pillar}
    </span>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2 className="text-h2 text-deep">{children}</h2>
      {action}
    </div>
  );
}
