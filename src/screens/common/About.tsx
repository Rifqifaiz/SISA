import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Cpu,
  FileCheck2,
  QrCode,
  RotateCcw,
  Scale,
  TrendingUp,
  Users,
} from 'lucide-react';
import { AppHeader, Screen, SectionTitle } from '../../components/Screen';
import { Button } from '../../components/Button';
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
    <Screen header={<AppHeader title="Tentang SISA" subtitle="Proposal Catalyst 2027 · Energy & Environment" back="/peran" />}>
      <div className="space-y-4 px-4 py-4 pb-8">
        {/* Hero identitas */}
        <section className="rounded-card bg-sisa-grad p-4 text-white shadow-card">
          <div className="flex items-center gap-3">
            <Logo size={44} variant="glass" />
            <div>
              <p className="font-heading text-[18px] font-bold tracking-[0.8px]">SISA</p>
              <p className="text-[12px] text-white/85">Sistem Inteligensi Sampah Adaptif</p>
            </div>
          </div>
          <p className="mt-3 font-heading text-[15px] font-semibold">
            “Cegah, pilah, olah. Jangan bakar datanya.”
          </p>
          <p className="mt-1.5 text-[12px] leading-5 text-white/90">
            Platform Web SISA + Dropbox Rangka Besi sederhana yang dijual sebagai <b>Paket ABSO Terkelola</b> kepada
            Pedagang Besar Farmasi (PBF) agar titik obat sisa berjalan aman, terpilah, dan dapat diaudit.
          </p>
        </section>

        {/* Alur 3 langkah */}
        <section className="card p-4">
          <SectionTitle>Alur SISA dalam 3 Langkah</SectionTitle>
          <ol className="space-y-2.5">
            {[
              {
                step: '1. Setor',
                desc: 'Warga/mahasiswa pindai QR pada dropbox rangka besi terkunci satu arah, lalu memilah ke kompartemen A, B, atau C. Tanpa login, atau login opsional untuk Poin SISA.',
                Icon: QrCode,
              },
              {
                step: '2. Segel & timbang',
                desc: 'Petugas apotek/klinik hanya menyegel dan menimbang kantong penuh (<1 menit, tanpa edukasi manual). Kantong A & B dijemput pengelola B3 berizin; kantong C ke pendaur ulang kertas.',
                Icon: Scale,
              },
              {
                step: '3. Bukti',
                desc: 'Portal PBF menyajikan jejak tiap kantong bersegel (chain of custody), berita acara pemusnahan, dan Laporan Triwulan Program Maturitas BPOM.',
                Icon: FileCheck2,
              },
            ].map(({ step, desc, Icon }) => (
              <li key={step} className="flex items-start gap-3 rounded-input bg-surface p-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-input bg-tint-2 text-mid">
                  <Icon size={18} aria-hidden="true" />
                </span>
                <div>
                  <p className="font-heading text-[13px] font-semibold text-deep">{step}</p>
                  <p className="mt-0.5 text-[12px] leading-[17px] text-ink-2">{desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Tiga Pilar & Kompartemen */}
        <section className="card p-4">
          <SectionTitle>Tiga Pilar &amp; Tiga Kompartemen</SectionTitle>
          <ul className="space-y-2 text-[12px] leading-[18px] text-ink-2">
            <li>
              <b className="text-deep">Cegah</b> · Edukasi digital pasif di Web Warga serta mencegah pencemaran
              lingkungan dan kebocoran obat sisa ke pasar gelap.
            </li>
            <li>
              <b className="text-deep">Pilah</b> · Tiga kompartemen A/B/C di dropbox rangka besi serta klasifikasi
              berbasis tabel kode ATC.
            </li>
            <li>
              <b className="text-deep">Olah</b> · Pemusnahan sah oleh pengelola limbah B3 berizin dan daur ulang kemasan
              sekunder kertas (dus &amp; brosur).
            </li>
          </ul>

          <div className="mt-3 grid gap-2">
            {(['A', 'B', 'C'] as const).map((key) => {
              const comp = COMPARTMENTS[key];
              return (
                <div
                  key={key}
                  className="flex items-center gap-2.5 rounded-input border px-3 py-2"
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
                    <p className="text-[11px] text-ink-2">{comp.routeLabel}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Model Bisnis Singkat */}
        <section className="card p-4">
          <SectionTitle>Model Bisnis Singkat</SectionTitle>
          <div className="divide-y divide-line rounded-input border border-line text-[12px]">
            <div className="flex justify-between gap-3 px-3 py-2.5">
              <span className="text-ink-2">Pembayar utama (PBF)</span>
              <span className="text-right font-semibold text-deep">
                Rp3,5 jt (retrofit) – Rp4 jt (dropbox baru) / titik / thn
              </span>
            </div>
            <div className="flex justify-between gap-3 px-3 py-2.5">
              <span className="text-ink-2">Kuota &amp; aktivasi</span>
              <span className="text-right font-medium text-ink">
                Kuota 24 kg/titik/thn · Aktivasi Rp5 jt (Cabang) / Rp10 jt (Regional)
              </span>
            </div>
            <div className="flex justify-between gap-3 px-3 py-2.5">
              <span className="text-ink-2">Warga &amp; apotek/klinik</span>
              <span className="text-right font-semibold text-ok">Gratis (Rp0)</span>
            </div>
            <div className="flex justify-between gap-3 px-3 py-2.5">
              <span className="text-ink-2">Insentif Poin SISA</span>
              <span className="text-right font-medium text-ink">Dibiayai mitra voucher (beban kas SISA Rp0)</span>
            </div>
            <div className="flex justify-between gap-3 px-3 py-2.5">
              <span className="text-ink-2">Kepatuhan limbah B3</span>
              <span className="text-right font-medium text-ink">SISA tidak memegang/mengangkut B3 di fase komersial</span>
            </div>
          </div>
        </section>

        {/* Tahapan & Roadmap Tahun 4+ */}
        <section className="card p-4">
          <SectionTitle action={<TrendingUp size={17} className="text-mid" aria-hidden="true" />}>
            Tahapan Skala &amp; Roadmap
          </SectionTitle>
          <div className="space-y-2.5 text-[12px]">
            <div className="rounded-input border-l-4 border-light bg-surface p-3">
              <p className="font-semibold text-deep">1. Living Lab Kampus (Jan–Jun 2027)</p>
              <p className="mt-0.5 text-ink-2">
                1–3 dropbox rangka besi di kampus UI; tim farmasi SISA menguji QR, verifikasi foto, dan audit sampel
                fisik (target ketepatan pemilahan ≥80%).
              </p>
            </div>
            <div className="rounded-input border-l-4 border-mid bg-surface p-3">
              <p className="font-semibold text-deep">2. Pilot 10 Titik Depok (Jul 2027)</p>
              <p className="mt-0.5 text-ink-2">
                7 apotek pelanggan PBF + 3 titik kampus co-branding PBF, lengkap dengan Laporan Triwulan Program
                Maturitas BPOM pertama.
              </p>
            </div>
            <div className="rounded-input border-l-4 border-deep bg-surface p-3">
              <p className="font-semibold text-deep">3. Skala 340 Titik Jaringan PBF (Bulan ke-36)</p>
              <p className="mt-0.5 text-ink-2">
                Ekspansi Jabodetabek, Makassar, dan kota besar lain; break-even operasional bulan ke-19 (115 titik
                aktif) dan balik modal bulan ke-35.
              </p>
            </div>
            <div className="flex items-start gap-2.5 rounded-input border border-dashed border-mid/50 bg-tint/55 p-3">
              <Cpu size={18} className="mt-0.5 shrink-0 text-mid" aria-hidden="true" />
              <div>
                <p className="font-semibold text-deep">Roadmap Tahun 4+: Mesin Pintar (Smart Dropbox)</p>
                <p className="mt-0.5 text-ink-2">
                  Khusus titik bervolume sangat tinggi (RS/kampus utama) berbasis dataset foto Tahun 1–3. Tidak dibuat
                  di prototipe MVP agar modal awal ringan dan balik modal tercapai dalam 35 bulan.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Tim Inti 5 Orang */}
        <section className="card p-4">
          <SectionTitle action={<Users size={17} className="text-mid" aria-hidden="true" />}>
            Tim Inti SISA (Universitas Indonesia)
          </SectionTitle>
          <ul className="divide-y divide-line/70">
            {TEAM.map((m) => (
              <li key={m.name} className="flex items-center justify-between gap-2 py-2.5 text-[13px]">
                <div>
                  <p className="font-semibold text-deep">{m.name}</p>
                  <p className="text-[11px] text-ink-2">{m.role}</p>
                </div>
                <span className="shrink-0 rounded-full bg-tint px-2.5 py-0.5 text-[11px] font-medium text-mid">
                  {m.major}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2.5 text-[11px] text-ink-2">
            Proposal Business Plan Catalyst 2027 · Futura Innovation Hub × Universitas Hasanuddin (Subtema Energy &amp;
            Environment).
          </p>
        </section>

        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="secondary" size="sm" icon={<RotateCcw size={16} />} onClick={() => setConfirmReset(true)}>
            Reset data demo
          </Button>
          <Button variant="gradient" size="sm" icon={<ArrowRight size={16} />} onClick={() => nav('/pbf')}>
            Buka Portal PBF
          </Button>
        </div>
      </div>

      <ModalDialog
        open={confirmReset}
        title="Reset data demo?"
        subtitle="Seluruh perubahan simulasi lintas 4 permukaan akan dikembalikan ke data awal."
        onClose={() => setConfirmReset(false)}
      >
        <p className="text-small text-ink-2">
          Gunakan tombol ini sebelum memulai sesi demo baru dari Skenario 1 sampai Skenario 6.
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
