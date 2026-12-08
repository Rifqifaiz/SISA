import { NavLink, useLocation, useParams } from 'react-router-dom';
import { Bell, Gift, History, Home, LayoutDashboard, Leaf, MapPin, UserRound, type LucideIcon } from 'lucide-react';
import { cx } from '../lib/format';

interface Item {
  to: string;
  label: string;
  Icon: LucideIcon;
  end?: boolean;
}

function Nav({ items }: { items: Item[] }) {
  return (
    <nav
      aria-label="Navigasi utama"
      className="grid shrink-0 border-t border-line bg-card px-2 pb-[max(6px,env(safe-area-inset-bottom))] pt-1.5"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map(({ to, label, Icon, end }) => (
        <NavLink
          key={label}
          to={to}
          end={end}
          className={({ isActive }) =>
            cx(
              'flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-label transition duration-200',
              isActive ? 'text-mid' : 'text-ink-2',
            )
          }
        >
          {({ isActive }) => (
            <>
              <span
                className={cx(
                  'grid h-8 w-14 place-items-center rounded-full transition duration-200',
                  isActive && 'bg-tint',
                )}
              >
                <Icon size={22} strokeWidth={2} />
              </span>
              <span>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

export function ApotekerNav() {
  return (
    <Nav
      items={[
        { to: '/apoteker', label: 'Beranda', Icon: Home, end: true },
        { to: '/apoteker/riwayat', label: 'Riwayat', Icon: History },
        { to: '/apoteker/dasbor', label: 'Dasbor', Icon: LayoutDashboard },
        { to: '/apoteker/profil', label: 'Profil', Icon: UserRound },
      ]}
    />
  );
}

export function WargaNav() {
  const { kode = 'SISA-CONTOH' } = useParams();
  const { search } = useLocation();
  const base = `/warga/${kode}`;
  return (
    <Nav
      items={[
        { to: `${base}${search}`, label: 'Pengingat', Icon: Bell, end: true },
        { to: `${base}/kembalikan${search}`, label: 'Kembalikan', Icon: MapPin },
        { to: `${base}/edukasi${search}`, label: 'Edukasi', Icon: Leaf },
        { to: `${base}/poin${search}`, label: 'Poin', Icon: Gift },
      ]}
    />
  );
}
