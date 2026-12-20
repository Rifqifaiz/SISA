import { NavLink } from 'react-router-dom';
import { BookOpen, Box, Gift, MapPin, PackageCheck, Scale, ScanLine, Trash2, type LucideIcon } from 'lucide-react';
import { cx } from '../lib/format';

interface NavItem {
  to: string;
  label: string;
  Icon: LucideIcon;
  end?: boolean;
}

function BottomNavBar({ items, ariaLabel }: { items: NavItem[]; ariaLabel: string }) {
  const compact = items.length >= 5;
  return (
    <nav
      aria-label={ariaLabel}
      className="grid shrink-0 border-t border-line bg-card px-1.5 pb-[max(6px,env(safe-area-inset-bottom))] pt-1.5"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map(({ to, label, Icon, end }) => (
        <NavLink
          key={label}
          to={to}
          end={end}
          className={({ isActive }) =>
            cx(
              'flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium transition duration-200',
              isActive ? 'text-mid font-semibold' : 'text-ink-2',
            )
          }
        >
          {({ isActive }) => (
            <>
              <span
                className={cx(
                  'grid h-8 place-items-center rounded-full transition duration-200',
                  compact ? 'w-11' : 'w-14',
                  isActive && 'bg-tint text-mid',
                )}
              >
                <Icon size={19} strokeWidth={2} aria-hidden="true" />
              </span>
              <span className="truncate">{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

/** Navigasi bawah Web Warga: Buang | Deteksi | Peta | Edukasi | Poin */
export function WargaNav() {
  return (
    <BottomNavBar
      ariaLabel="Navigasi Web Warga"
      items={[
        { to: '/warga', label: 'Buang', Icon: Trash2, end: true },
        { to: '/warga/deteksi', label: 'Deteksi', Icon: ScanLine },
        { to: '/warga/peta', label: 'Peta', Icon: MapPin },
        { to: '/warga/edukasi', label: 'Edukasi', Icon: BookOpen },
        { to: '/warga/poin', label: 'Poin', Icon: Gift },
      ]}
    />
  );
}

/** Navigasi bawah Aplikasi Lokasi: Kotak | Segel | Serah */
export function LokasiNav() {
  return (
    <BottomNavBar
      ariaLabel="Navigasi Aplikasi Lokasi"
      items={[
        { to: '/lokasi', label: 'Kotak', Icon: Box, end: true },
        { to: '/lokasi/segel', label: 'Segel', Icon: Scale },
        { to: '/lokasi/serah', label: 'Serah', Icon: PackageCheck },
      ]}
    />
  );
}
