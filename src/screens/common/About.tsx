import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Cpu,
  FileCheck2,
  Layers,
  QrCode,
  RotateCcw,
  Scale,
  TrendingUp,
  Users,
} from 'lucide-react';
import { AppHeader, Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { Disclosure } from '../../components/Disclosure';
import { Logo } from '../../components/Logo';
import { ModalDialog } from '../../components/ModalDialog';
import { COMPARTMENTS } from '../../types';
import { useSisa } from '../../store/SisaContext';

const TEAM: Array<{ name: string; role: string; major: string }> = [
  { name: 'Mohammad Rifqi Faiz', role: 'Chief Executive Officer', major: 'Farmasi UI' },
  { name: 'Kelvin Ricardo', role: 'Chief Operating Officer', major: 'Farmasi UI' },
  { name: 'Dionisio Ariel Nanulaita', role: 'Chief Product Officer', major: 'Farmasi UI' },
  { name: 'Alfie Vere Likhie', role: 'Chief Impact Officer', major: 'Kedokteran UI' },
  { name: 'Yuda Ardiansyah', role: 'Chief Financial Officer', major: 'FEB UI' },
];

export default function About() {
  const { resetDemo, showToast } = useSisa();
  const nav = useNavigate();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <Screen header={<AppHeader title="Tentang SISA" subtitle="Ketuk tiap menu untuk melihat detail" back="/peran" />}>
      <div className="space-y-3.5 px-4 py-4 pb-8">
        {/* Ringkasan Singkat */}
        <section className="rounded-card bg-sisa-grad p-5 text-white shadow-card">
          <div className="flex items-center gap-3">
            <Logo size={44} variant="glass" />
            <div>
              <p className="font-heading text-[19px] font-bold tracking-[0.8px]">SISA</p>
              <p className="text-[12px] text-white/85">Paket ABSO Terkelola · Catalyst 2027</p>
            </div>
          </div>
          <p className="mt-3 font-heading text-[15px] font-semibold">
            “Cegah, pilah, olah. Jangan bakar datanya.”
          </p>
        </section>

        {/* Menu 1: Alur 3 Langkah (terbuka pertama agar langsung paham) */}
        <Disclosure
          defaultOpen
          title="Alur Kerja dalam 3 Langkah"
          subtitle="Setor → Segel & timbang → Bukti PBF"
          icon={
            <span className="grid h-9 w-9 place-items-center rounded-input bg-tint text-mid">
              <QrCode size={18} aria-hidden="true" />
            </span>
          }
        >
          <ol className="space-y-2.5">
            {[
              {
                step: '1. Setor',
                desc: 'Warga pindai QR di dropbox rangka besi, lalu pilah ke kompartemen A, B, atau C. Tanpa login, atau login opsional untuk Poin SISA.',
                Icon: QrCode,
              },
              {
                step: '2. Segel & timbang',
                desc: 'Petugas apotek/klinik cukup segel & timbang kantong penuh (<1 menit). Kantong A & B ke pengelola B3 berizin; kantong C ke pendaur ulang kertas.',
                Icon: Scale,
              },
              {
                step: '3. Bukti',
                desc: 'Portal PBF menampilkan jejak per segel (chain of custody), berita acara pemusnahan, dan Laporan Triwulan Program Maturitas BPOM.',
                Icon: FileCheck2,
              },
            ].map(({ step, desc, Icon }) => (
              <li key={step} className="flex items-start gap-3 rounded-input bg-surface p-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-input bg-tint-2 text-mid">
                  <Icon size={16} aria-hidden="true" />
                </span>
                <div>
                  <p className="font-heading text-[13px] font-semibold text-deep">{step}</p>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-ink-2">{desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </Disclosure>

        {/* Menu 2: 3 Pilar & 3 Kompartemen */}
        <Disclosure
          title="Tiga Pilar & Kompartemen A / B / C"
          subtitle="Makna Cegah, Pilah, Olah"
          icon={
            <span className="grid h-9 w-9 place-items-center rounded-input bg-tint text-mid">
              <Layers size={18} aria-hidden="true" />
            </span>
          }
        >
          <div className="space-y-3">
            <ul className="space-y-2 text-[12.5px] leading-relaxed text-ink-2">
              <li>
                <b className="text-deep">Cegah:</b> edukasi digital pasif di Web Warga serta mencegah pencemaran dan
                kebocoran obat ke pasar gelap.
              </li>
              <li>
                <b className="text-deep">Pilah:</b> tiga kompartemen A/B/C + klasifikasi berbasis tabel kode ATC.
              </li>
              <li>
                <b className="text-deep">Olah:</b> pemusnahan sah pengelola B3 berizin + daur ulang kemasan sekunder.
              </li>
            </ul>

            <div className="grid gap-2">
              {(['A', 'B', 'C'] as const).map((key) => {
                const comp = COMPARTMENTS[key];
                return (
                  <div
                    key={key}
                    className="flex items-center gap-2.5 rounded-input border px-3 py-2.5"
                    style={{ borderColor: `${comp.color}40`, backgroundColor: comp.softBg }}
                  >
                    <span
                      className="grid h-7 w-7 shrink-0 place-items-center rounded-full font-heading text-[13px] font-bold text-white"
                      style={{ backgroundColor: comp.color }}
                    >
                      {key}
                    </span>
                    <div className="min-w-0 text-[12px]">
                      <p className="font-semibold text-deep">{comp.shortName}</p>
                      <p className="text-ink-2">{comp.routeLabel}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Disclosure>

        {/* Menu 3: Model Bisnis */}
        <Disclosure
          title="Model Bisnis Singkat"
          subtitle="PBF pembayar utama · Warga & lokasi gratis"
          icon={
            <span className="grid h-9 w-9 place-items-center rounded-input bg-tint text-mid">
              <Briefcase size={18} aria-hidden="true" />
            </span>
          }
        >
          <div className="divide-y divide-line rounded-input border border-line text-[12.5px]">
            <div className="flex justify-between gap-3 px-3 py-2.5">
              <span className="text-ink-2">Pembayar utama (PBF)</span>
              <span className="text-right font-semibold text-deep">Rp3,5 jt – Rp4 jt / titik / thn</span>
            </div>
            <div className="flex justify-between gap-3 px-3 py-2.5">
              <span className="text-ink-2">Kuota tahunan</span>
              <span className="text-right font-medium text-ink">24 kg / titik / tahun</span>
            </div>
            <div className="flex justify-between gap-3 px-3 py-2.5">
              <span className="text-ink-2">Warga &amp; lokasi mitra</span>
              <span className="text-right font-semibold text-ok">Gratis (Rp0)</span>
            </div>
            <div className="flex justify-between gap-3 px-3 py-2.5">
              <span className="text-ink-2">Poin SISA</span>
              <span className="text-right font-medium text-ink">Dibiayai mitra voucher</span>
            </div>
            <div className="flex justify-between gap-3 px-3 py-2.5">
              <span className="text-ink-2">Limbah B3</span>
              <span className="text-right font-medium text-ink">SISA tidak memegang/mengangkut B3</span>
            </div>
          </div>
        </Disclosure>

        {/* Menu 4: Tahapan & Roadmap Tahun 4+ */}
        <Disclosure
          title="Tahapan & Roadmap Tahun 4+"
          subtitle="Living Lab → Pilot 10 titik → 340 titik"
          icon={
            <span className="grid h-9 w-9 place-items-center rounded-input bg-tint text-mid">
              <TrendingUp size={18} aria-hidden="true" />
            </span>
          }
        >
          <div className="space-y-2.5 text-[12.5px]">
            <div className="rounded-input border-l-4 border-light bg-surface p-3">
              <p className="font-semibold text-deep">1. Living Lab Kampus (Jan–Jun 2027)</p>
              <p className="mt-0.5 text-ink-2">1–3 dropbox kampus UI + audit sampel tim farmasi (target ≥80%).</p>
            </div>
            <div className="rounded-input border-l-4 border-mid bg-surface p-3">
              <p className="font-semibold text-deep">2. Pilot 10 Titik Depok (Jul 2027)</p>
              <p className="mt-0.5 text-ink-2">7 apotek + 3 titik kampus co-branding PBF.</p>
            </div>
            <div className="rounded-input border-l-4 border-deep bg-surface p-3">
              <p className="font-semibold text-deep">3. Skala 340 Titik Jaringan PBF (Bulan ke-36)</p>
              <p className="mt-0.5 text-ink-2">Ekspansi jaringan PBF; balik modal bulan ke-35.</p>
            </div>
            <div className="flex items-start gap-2.5 rounded-input border border-dashed border-mid/50 bg-tint/55 p-3">
              <Cpu size={17} className="mt-0.5 shrink-0 text-mid" aria-hidden="true" />
              <div>
                <p className="font-semibold text-deep">Roadmap Tahun 4+: Mesin Pintar (Smart Dropbox)</p>
                <p className="mt-0.5 text-ink-2">Khusus titik bervolume sangat tinggi berbasis dataset Tahun 1–3.</p>
              </div>
            </div>
          </div>
        </Disclosure>

        {/* Menu 5: Tim Inti */}
        <Disclosure
          title="Tim Inti SISA"
          subtitle="Universitas Indonesia · 5 anggota"
          icon={
            <span className="grid h-9 w-9 place-items-center rounded-input bg-tint text-mid">
              <Users size={18} aria-hidden="true" />
            </span>
          }
        >
          <ul className="divide-y divide-line/70">
            {TEAM.map((m) => (
              <li key={m.name} className="flex items-center justify-between gap-2 py-2.5 text-[13px]">
                <div>
                  <p className="font-semibold text-deep">{m.name}</p>
                  <p className="text-[12px] text-ink-2">{m.role}</p>
                </div>
                <span className="shrink-0 rounded-full bg-tint px-2.5 py-0.5 text-[11px] font-medium text-mid">
                  {m.major}
                </span>
              </li>
            ))}
          </ul>
        </Disclosure>

        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <Button variant="secondary" size="sm" icon={<RotateCcw size={15} />} onClick={() => setConfirmReset(true)}>
            Reset demo
          </Button>
          <Button variant="gradient" size="sm" icon={<ArrowRight size={15} />} onClick={() => nav('/pbf')}>
            Buka Portal PBF
          </Button>
        </div>
      </div>

      <ModalDialog
        open={confirmReset}
        title="Reset data demo?"
        subtitle="Kembalikan semua simulasi ke data awal."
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
              showToast('Data demo berhasil dikembalikan');
              nav('/peran');
            }}
          >
            Reset
          </Button>
        </div>
      </ModalDialog>
    </Screen>
  );
}
