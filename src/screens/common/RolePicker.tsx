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
  desc: string;
  to: string;
  badge: string;
  highlight?: boolean;
  Icon: LucideIcon;
}

/** Tepat 4 permukaan dalam satu Platform Web SISA, urutan dan nama sesuai proposal Catalyst 2027. */
const ROLES: RoleOption[] = [
  {
    title: 'Web Warga & Mahasiswa (tanpa instal, login opsional)',
    desc: 'Pindai QR dropbox, Mode Cepat tanpa login atau Mode Berpoin terverifikasi foto, peta titik, edukasi AMR, pengingat .ics.',
    to: '/warga',
    badge: '1 · Setor Mandiri',
    Icon: QrCode,
  },
  {
    title: 'Aplikasi Lokasi (apotek & klinik kampus)',
    desc: 'Status isi kotak A/B/C, segel & timbang <1 menit, dan tanda tangan digital serah terima ke pengelola B3 & pendaur ulang.',
    to: '/lokasi',
    badge: '2 · Tuan Rumah',
    Icon: Store,
  },
  {
    title: 'Konsol Operator & Verifikator Farmasi SISA (+ akses baca Dinkes/BPOM)',
    desc: 'Antrean verifikasi foto (AI OCR + tabel ATC), audit sampel living lab, rute milk-run, rekonsiliasi berat, dan sinyal dini.',
    to: '/konsol',
    badge: '3 · Operator & Regulator',
    Icon: ShieldCheck,
  },
  {
    title: 'Portal PBF (produk utama yang dibayar)',
    desc: 'Ringkasan kontrak Paket ABSO Terkelola, kg terpilah triwulan, chain of custody, dan Laporan Triwulan Program Maturitas BPOM.',
    to: '/pbf',
    badge: '4 · Produk Utama B2B',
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

  const authStatusFor = (to: string): { label: string; active: boolean } => {
    if (to === '/warga') {
      return wargaAccount
        ? { label: `Aktif: ${wargaAccount.name.split(' ')[0]}`, active: true }
        : wargaGuestEntered
          ? { label: 'Aktif: Mode Cepat', active: true }
          : { label: 'Login Opsional / Tanpa Login', active: false };
    }
    if (to === '/lokasi') {
      return lokasiSession
        ? { label: `Aktif: ${lokasiSession.pointCode}`, active: true }
        : { label: 'Login Petugas Lokasi', active: false };
    }
    if (to === '/konsol') {
      return konsolSession
        ? { label: `Aktif: ${konsolSession.role === 'regulator' ? 'Dinkes/BPOM' : 'Verifikator'}`, active: true }
        : { label: 'Login Verifikator / BPOM', active: false };
    }
    return pbfSession
      ? { label: `Aktif: ${pbfSession.contractCode}`, active: true }
      : { label: 'Login Klien PBF', active: false };
  };

  return (
    <Screen>
      <section className="rounded-b-sheet bg-sisa-grad px-5 pb-6 pt-5 text-white">
        <div className="flex items-center gap-3">
          <Logo size={46} variant="glass" />
          <div>
            <p className="font-heading text-[21px] font-bold leading-7 tracking-[1px]">SISA</p>
            <p className="text-[12px] text-white/85">Sistem Inteligensi Sampah Adaptif</p>
          </div>
        </div>
        <p className="mt-4 font-heading text-[16px] font-semibold leading-6">
          “Cegah, pilah, olah. Jangan bakar datanya.”
        </p>
        <p className="mt-1 text-[12px] text-white/85">
          Platform Web SISA + Dropbox Rangka Besi dalam Paket ABSO Terkelola untuk PBF.
        </p>
      </section>

      <div className="px-4 pb-7 pt-5">
        <h1 className="text-h1 text-deep">Masuk sebagai</h1>
        <p className="mt-0.5 text-small text-ink-2">Satu platform, empat permukaan pengguna.</p>

        <div className="mt-3.5 space-y-2.5">
          {ROLES.map(({ title, desc, to, badge, highlight, Icon }, idx) => {
            const auth = authStatusFor(to);
            return (
              <button
                key={title}
                type="button"
                onClick={() => nav(to)}
                style={{ animationDelay: `${40 + idx * 55}ms` }}
                className={`card sisa-rise flex w-full items-start gap-3.5 p-3.5 text-left transition duration-200 hover:border-mid/60 active:scale-[0.99] ${
                  highlight ? 'border-mid/50 bg-gradient-to-br from-white to-tint/70 ring-1 ring-mid/20' : ''
                }`}
              >
                <span
                  className={`mt-0.5 grid h-12 w-12 shrink-0 place-items-center rounded-card ${
                    highlight ? 'bg-deep text-light' : 'bg-tint-2 text-mid'
                  }`}
                >
                  <Icon size={23} strokeWidth={2} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-block rounded-full bg-tint px-2 py-0.5 text-[10px] font-semibold text-mid">
                      {badge}
                    </span>
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        auth.active ? 'bg-compC-bg text-ok' : 'bg-surface text-ink-2 ring-1 ring-inset ring-line'
                      }`}
                    >
                      {auth.label}
                    </span>
                  </span>
                  <span className="mt-1 block font-heading text-[14px] font-semibold leading-5 text-deep">{title}</span>
                  <span className="mt-1 block text-[12px] leading-[17px] text-ink-2">{desc}</span>
                </span>
                <ChevronRight size={20} className="mt-3 shrink-0 text-ink-3" strokeWidth={2} aria-hidden="true" />
              </button>
            );
          })}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <Link
            to="/tentang"
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-btn border border-line bg-card px-3 text-[13px] font-semibold text-mid transition hover:bg-tint"
          >
            <Info size={16} aria-hidden="true" />
            Tentang SISA
          </Link>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-btn border border-line bg-card px-3 text-[13px] font-semibold text-ink-2 transition hover:bg-tint"
          >
            <RotateCcw size={15} aria-hidden="true" />
            Reset data demo
          </button>
        </div>
      </div>

      <ModalDialog
        open={confirmReset}
        title="Reset data demo?"
        subtitle="Kembalikan seluruh simulasi lintas permukaan ke kondisi awal."
        onClose={() => setConfirmReset(false)}
      >
        <p className="text-small text-ink-2">
          Klaim poin, segel kantong baru, tanda tangan serah terima, dan jadwal rute buatan demo akan dihapus lalu
          dikembalikan ke data simulasi awal.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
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
