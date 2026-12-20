import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  ChevronRight,
  Info,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Store,
  type LucideIcon,
} from 'lucide-react';
import { Screen } from '../../components/Screen';
import { Logo } from '../../components/Logo';
import { ModalDialog } from '../../components/ModalDialog';
import { Button } from '../../components/Button';
import { useSisa } from '../../store/SisaContext';

interface RoleOption {
  title: string;
  shortHint: string;
  to: string;
  highlight?: boolean;
  Icon: LucideIcon;
}

/** Tepat 4 permukaan dalam satu Platform Web SISA, urutan dan nama sesuai proposal Catalyst 2027. */
const ROLES: RoleOption[] = [
  {
    title: 'Web Warga & Mahasiswa (tanpa instal, login opsional)',
    shortHint: 'Buang obat, deteksi kamera, peta & poin',
    to: '/warga',
    Icon: QrCode,
  },
  {
    title: 'Aplikasi Lokasi (apotek & klinik kampus)',
    shortHint: 'Isi kotak, segel < 1 menit & serah terima',
    to: '/lokasi',
    Icon: Store,
  },
  {
    title: 'Konsol Operator & Verifikator Farmasi SISA (+ akses baca Dinkes/BPOM)',
    shortHint: 'Verifikasi ATC, rute B3 & sinyal dini',
    to: '/konsol',
    Icon: ShieldCheck,
  },
  {
    title: 'Portal PBF (produk utama yang dibayar)',
    shortHint: 'Chain of custody & Laporan Maturitas BPOM',
    to: '/pbf',
    highlight: true,
    Icon: Building2,
  },
];

export default function RolePicker() {
  const nav = useNavigate();
  const {
    wargaAccount,
    wargaGuestEntered,
    lokasiSession,
    konsolSession,
    pbfSession,
    resetDemo,
    showToast,
  } = useSisa();
  const [confirmReset, setConfirmReset] = useState(false);

  const isRoleActive = (to: string): boolean => {
    if (to === '/warga') return Boolean(wargaAccount || wargaGuestEntered);
    if (to === '/lokasi') return Boolean(lokasiSession);
    if (to === '/konsol') return Boolean(konsolSession);
    return Boolean(pbfSession);
  };

  return (
    <Screen>
      {/* Header rata & bersih tanpa teks berlebih */}
      <section className="bg-sisa-grad px-6 pb-6 pt-7 text-white">
        <div className="flex items-center gap-3.5">
          <Logo size={46} variant="glass" />
          <div>
            <p className="font-heading text-[22px] font-bold leading-7 tracking-[1px]">SISA</p>
            <p className="text-[12.5px] text-white/85">Sistem Inteligensi Sampah Adaptif</p>
          </div>
        </div>
        <p className="mt-4 font-heading text-[16px] font-semibold leading-6 text-white">
          “Cegah, pilah, olah. Jangan bakar datanya.”
        </p>
      </section>

      <div className="px-4 pb-8 pt-6">
        <div className="mb-4 flex items-baseline justify-between">
          <h1 className="text-h1 text-deep">Masuk sebagai</h1>
          <span className="text-[12px] text-ink-3">4 permukaan</span>
        </div>

        <div className="space-y-3">
          {ROLES.map(({ title, shortHint, to, highlight, Icon }, idx) => {
            const active = isRoleActive(to);
            return (
              <button
                key={title}
                type="button"
                onClick={() => nav(to)}
                style={{ animationDelay: `${30 + idx * 45}ms` }}
                className={`card sisa-rise flex w-full items-center gap-3.5 p-4 text-left transition duration-200 hover:border-mid/60 active:scale-[0.99] ${
                  highlight ? 'border-mid/45 bg-gradient-to-br from-white to-tint/60' : ''
                }`}
              >
                <span
                  className={`grid h-12 w-12 shrink-0 place-items-center rounded-card ${
                    highlight ? 'bg-deep text-light' : 'bg-tint text-mid'
                  }`}
                >
                  <Icon size={22} strokeWidth={2} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="font-heading text-[14px] font-semibold leading-5 text-deep">{title}</span>
                  </span>
                  <span className="mt-1 flex items-center gap-2 text-[12px] text-ink-2">
                    {active && (
                      <span
                        className="inline-block h-2 w-2 shrink-0 rounded-full bg-ok"
                        title="Sesi aktif"
                        aria-label="Sesi aktif"
                      />
                    )}
                    <span className="truncate">{shortHint}</span>
                  </span>
                </span>
                <ChevronRight size={19} className="shrink-0 text-ink-3" strokeWidth={2} aria-hidden="true" />
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <Link
            to="/tentang"
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-btn border border-line bg-card px-3 text-[13px] font-semibold text-mid transition hover:bg-tint"
          >
            <Info size={16} aria-hidden="true" />
            Tentang SISA
          </Link>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-btn border border-line bg-card px-3 text-[13px] font-semibold text-ink-2 transition hover:bg-tint"
          >
            <RotateCcw size={15} aria-hidden="true" />
            Reset demo
          </button>
        </div>
      </div>

      <ModalDialog
        open={confirmReset}
        title="Reset data demo?"
        subtitle="Semua data simulasi dikembalikan ke kondisi awal."
        onClose={() => setConfirmReset(false)}
      >
        <div className="mt-2 grid grid-cols-2 gap-2.5">
          <Button variant="secondary" size="sm" autoFocus onClick={() => setConfirmReset(false)}>
            Batal
          </Button>
          <Button
            size="sm"
            onClick={() => {
              resetDemo();
              setConfirmReset(false);
              showToast('Data demo berhasil dikembalikan ke awal');
            }}
          >
            Reset sekarang
          </Button>
        </div>
      </ModalDialog>
    </Screen>
  );
}
