import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cx } from '../lib/format';

interface DisclosureProps {
  title: string;
  subtitle?: string;
  badge?: string;
  icon?: ReactNode;
  defaultOpen?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * Panel ringkas yang dapat dibuka/tutup untuk menjaga antarmuka tetap bersih.
 * Info detail hanya muncul ketika pengguna mengetuk judul menu.
 */
export function Disclosure({
  title,
  subtitle,
  badge,
  icon,
  defaultOpen = false,
  className,
  children,
}: DisclosureProps) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <section className={cx('card overflow-hidden', className)}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-[52px] w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-surface/80"
      >
        {icon && <span className="shrink-0">{icon}</span>}
        <span className="min-w-0 flex-1">
          <span className="block font-heading text-[14px] font-semibold leading-snug text-deep">{title}</span>
          {subtitle && <span className="mt-0.5 block text-[12px] text-ink-2">{subtitle}</span>}
        </span>
        {badge && (
          <span className="shrink-0 rounded-full bg-tint px-2.5 py-0.5 text-[11px] font-semibold text-mid">
            {badge}
          </span>
        )}
        <ChevronDown
          size={18}
          aria-hidden="true"
          className={cx('shrink-0 text-ink-3 transition-transform duration-200', open && 'rotate-180 text-mid')}
        />
      </button>

      {open && (
        <div id={panelId} className="border-t border-line/80 px-4 py-3.5 animate-fade">
          {children}
        </div>
      )}
    </section>
  );
}
