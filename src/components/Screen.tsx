import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, Users } from 'lucide-react';
import { DemoBanner } from './DemoBanner';
import { LokasiNav, WargaNav } from './BottomNav';
import { cx } from '../lib/format';

interface ScreenProps {
  header?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  nav?: 'warga' | 'lokasi';
  mainClassName?: string;
  banner?: boolean;
}

/** Kerangka layar mobile-first: banner prototipe, header, area gulir, footer, navigasi bawah. */
export function Screen({ header, children, footer, nav, mainClassName, banner = true }: ScreenProps) {
  return (
    <div className="flex min-h-0 flex-1 animate-fade flex-col">
      {banner && <DemoBanner />}
      {header}
      <main className={cx('scroll-area min-h-0 flex-1 overflow-y-auto overflow-x-hidden', mainClassName)}>
        {children}
      </main>
      {footer && (
        <div className="shrink-0 border-t border-line bg-card px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
          {footer}
        </div>
      )}
      {nav === 'warga' && <WargaNav />}
      {nav === 'lokasi' && <LokasiNav />}
    </div>
  );
}

export function RoleSwitch({ tone = 'light', label }: { tone?: 'light' | 'glass'; label?: string }) {
  const nav = useNavigate();
  return (
    <button
      type="button"
      onClick={() => nav('/peran')}
      aria-label="Ganti peran"
      className={cx(
        'inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full transition duration-200',
        label ? 'px-3.5 text-[12px] font-semibold' : 'w-11',
        tone === 'glass'
          ? 'border border-white/25 bg-white/15 text-white hover:bg-white/25'
          : 'border border-line bg-card text-deep hover:bg-tint',
      )}
    >
      <Users size={18} strokeWidth={2} aria-hidden="true" />
      {label && <span>{label}</span>}
    </button>
  );
}

interface AppHeaderProps {
  title: string;
  subtitle?: ReactNode;
  back?: string;
  right?: ReactNode;
  roleSwitch?: boolean;
}

export function AppHeader({ title, subtitle, back, right, roleSwitch = true }: AppHeaderProps) {
  const nav = useNavigate();
  return (
    <header className="flex min-h-[60px] shrink-0 items-center gap-1.5 border-b border-line bg-card px-2.5 py-2">
      {back ? (
        <button
          type="button"
          aria-label="Kembali"
          onClick={() => nav(back)}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-deep transition hover:bg-tint"
        >
          <ChevronLeft size={22} strokeWidth={2} aria-hidden="true" />
        </button>
      ) : (
        <span className="w-1.5" aria-hidden="true" />
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[17px] font-semibold leading-6 text-deep">{title}</h1>
        {subtitle && <div className="truncate text-[12px] text-ink-2">{subtitle}</div>}
      </div>
      {right}
      {roleSwitch && <RoleSwitch />}
    </header>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2.5 flex items-center justify-between gap-2">
      <h2 className="text-h2 text-deep">{children}</h2>
      {action}
    </div>
  );
}
