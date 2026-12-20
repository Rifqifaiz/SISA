import { useState, type FormEvent } from 'react';
import { ArrowRight, Gift, LogIn, QrCode, ShieldCheck } from 'lucide-react';
import { AppHeader, Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { useSisa } from '../../store/SisaContext';

/** Pintu masuk khusus Permukaan 1: Web Warga & Mahasiswa (login opsional atau Mode Cepat tanpa login). */
export default function WargaLoginGate() {
  const { loginWarga, enterWargaGuest, showToast } = useSisa();
  const [name, setName] = useState('Rani Maharani');
  const [email, setEmail] = useState('rani.ui@contoh.id');

  const handleLogin = (e: FormEvent) => {
    e.preventDefault();
    loginWarga(name, email);
    showToast(`Masuk Web Warga sebagai ${name.trim() || 'Rani Maharani'} (Mode Berpoin)`);
  };

  const handleGuest = () => {
    enterWargaGuest();
    showToast('Masuk Web Warga tanpa login (Mode Cepat)');
  };

  return (
    <Screen
      header={
        <AppHeader
          title="Masuk Web Warga"
          subtitle="Permukaan 1 · Tanpa instal, login opsional"
          back="/peran"
          roleSwitch={false}
        />
      }
    >
      <div className="space-y-4 px-4 py-5">
        <section className="rounded-card bg-gradient-to-br from-mid to-mid-2 p-4 text-white shadow-card">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-input bg-white/15 text-light">
              <QrCode size={22} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.6px] text-light">
                1 · Web Warga &amp; Mahasiswa
              </p>
              <h2 className="font-heading text-[16px] font-bold">Setor Obat Sisa Mandiri</h2>
            </div>
          </div>
          <p className="mt-2.5 text-[12px] leading-5 text-white/90">
            Pilih masuk dengan akun untuk mengumpulkan <b>Poin SISA</b> (+20 poin/transaksi, maks. 1×/minggu), atau
            langsung buang tanpa login.
          </p>
        </section>

        {/* Opsi 1: Login Akun Warga (Mode Berpoin) */}
        <form onSubmit={handleLogin} className="card space-y-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-[15px] font-semibold text-deep">Login Akun Warga (Mode Berpoin)</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-tint px-2 py-0.5 text-[10px] font-semibold text-mid">
              <Gift size={11} aria-hidden="true" />
              +20 poin
            </span>
          </div>
          <p className="text-[12px] text-ink-2">
            Gunakan nama &amp; email dummy simulasi (data sudah terisi, langsung klik masuk atau ubah).
          </p>

          <div>
            <label htmlFor="gate-warga-name" className="mb-1 block text-[12px] font-semibold text-deep">
              Nama mahasiswa / warga (simulasi)
            </label>
            <input
              id="gate-warga-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
            />
          </div>

          <div>
            <label htmlFor="gate-warga-email" className="mb-1 block text-[12px] font-semibold text-deep">
              Email akun (dummy)
            </label>
            <input
              id="gate-warga-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
            />
          </div>

          <Button type="submit" variant="gradient" block icon={<LogIn size={17} />}>
            Masuk dengan Akun Warga
          </Button>
        </form>

        {/* Pemisah */}
        <div className="flex items-center gap-3 text-[11px] font-medium text-ink-3">
          <span className="h-px flex-1 bg-line" />
          <span>atau tanpa akun</span>
          <span className="h-px flex-1 bg-line" />
        </div>

        {/* Opsi 2: Tanpa Login (Mode Cepat) */}
        <section className="card space-y-2.5 border-mid/35 bg-tint/45 p-4">
          <div className="flex items-start gap-2.5">
            <ShieldCheck size={18} className="mt-0.5 shrink-0 text-mid" aria-hidden="true" />
            <div>
              <h2 className="font-heading text-[14px] font-semibold text-deep">Lanjut Tanpa Login (Mode Cepat)</h2>
              <p className="mt-0.5 text-[12px] text-ink-2">
                Pindai QR dropbox, ikuti panduan pemilahan A/B/C, dan buang obat sisa tanpa menyimpan data pribadi.
              </p>
            </div>
          </div>
          <Button variant="secondary" block icon={<ArrowRight size={16} />} onClick={handleGuest}>
            Lanjut Tanpa Login (Mode Cepat)
          </Button>
        </section>
      </div>
    </Screen>
  );
}
