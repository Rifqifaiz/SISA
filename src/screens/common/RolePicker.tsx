import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Info, LayoutDashboard, Pill, QrCode, type LucideIcon } from 'lucide-react';
import { Screen } from '../../components/Screen';
import { Logo } from '../../components/Logo';

interface Role {
  title: string;
  desc: string;
  to: string;
  Icon: LucideIcon;
}

const ROLES: Role[] = [
  {
    title: 'Apoteker / TTK',
    desc: 'Catat penyerahan antibiotik, pilah obat sisa, dan setor blister kosong.',
    to: '/apoteker/login',
    Icon: Pill,
  },
  {
    title: 'Warga',
    desc: 'Pengingat minum obat, peta apotek mitra, & klaim Poin SISA. Tanpa login.',
    to: '/warga',
    Icon: QrCode,
  },
  {
    title: 'Pemantau (Dinkes/BPOM)',
    desc: 'Dasbor sinyal dini dari data penyerahan dan pengembalian obat.',
    to: '/pemantau',
    Icon: LayoutDashboard,
  },
];

export default function RolePicker() {
  const nav = useNavigate();
  return (
    <Screen>
      <section className="rounded-b-sheet bg-sisa-grad px-5 pb-7 pt-6 text-white">
        <div className="flex items-center gap-3">
          <Logo size={48} variant="glass" />
          <div>
            <p className="text-[22px] font-bold leading-7 tracking-[1px]">SISA</p>
            <p className="text-small text-white/80">Sistem Inteligensi Sampah Adaptif</p>
          </div>
        </div>
        <p className="mt-5 text-h2 font-medium leading-6">
          “Sampah obat adalah data kesehatan yang selama ini kita bakar.”
        </p>
        <span className="glass mt-4 inline-flex rounded-full px-3 py-1 text-label">Cegah – Pilah – Olah</span>
      </section>

      <div className="px-5 pb-8 pt-6">
        <h1 className="text-h1 text-deep">Masuk sebagai</h1>
        <p className="mt-1 text-body text-ink-2">Pilih peran untuk mencoba prototipe.</p>

        <div className="mt-4 space-y-3">
          {ROLES.map(({ title, desc, to, Icon }, idx) => (
            <button
              key={title}
              type="button"
              onClick={() => nav(to)}
              style={{ animationDelay: `${60 + idx * 70}ms` }}
              className="card sisa-rise flex w-full items-center gap-4 p-4 text-left transition duration-200 active:scale-[0.99] active:shadow-lift"
            >
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-card bg-tint-2 text-mid">
                <Icon size={26} strokeWidth={2} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-h2 text-deep">{title}</span>
                <span className="mt-0.5 block text-small text-ink-2">{desc}</span>
              </span>
              <ChevronRight size={22} className="shrink-0 text-ink-3" strokeWidth={2} />
            </button>
          ))}
        </div>

        <Link
          to="/tentang"
          className="mt-5 flex h-11 items-center justify-center gap-2 rounded-btn text-[15px] font-semibold text-mid active:bg-tint"
        >
          <Info size={18} strokeWidth={2} /> Tentang SISA
        </Link>
      </div>
    </Screen>
  );
}
