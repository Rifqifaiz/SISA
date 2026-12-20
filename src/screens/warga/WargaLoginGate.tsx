import { useState, type FormEvent } from 'react';
import { ArrowRight, LogIn, QrCode } from 'lucide-react';
import { AppHeader, Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { useSisa } from '../../store/SisaContext';

/** Pintu masuk khusus Permukaan 1: Web Warga & Mahasiswa (ringkas, mudah dipahami). */
export default function WargaLoginGate() {
  const { loginWarga, enterWargaGuest, showToast } = useSisa();
  const [name, setName] = useState('Rani Maharani');
  const [email, setEmail] = useState('rani.ui@contoh.id');

  const handleLogin = (e: FormEvent) => {
    e.preventDefault();
    loginWarga(name, email);
    showToast(`Masuk sebagai ${name.trim() || 'Rani Maharani'}`);
  };

  const handleGuest = () => {
    enterWargaGuest();
    showToast('Masuk Mode Cepat tanpa login');
  };

  return (
    <Screen header={<AppHeader title="Web Warga" subtitle="Tanpa instal · Login opsional" back="/peran" roleSwitch={false} />}>
      <div className="space-y-4 px-4 py-6">
        <div className="flex items-center gap-3 px-1">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-card bg-tint text-mid">
            <QrCode size={24} aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-heading text-[18px] font-bold text-deep">Setor Obat Sisa</h2>
            <p className="text-[13px] text-ink-2">Bisa langsung buang, atau login untuk Poin SISA.</p>
          </div>
        </div>

        {/* Pilihan Tercepat: Langsung tanpa login */}
        <Button variant="gradient" block icon={<ArrowRight size={17} />} onClick={handleGuest}>
          Langsung Masuk (Tanpa Login)
        </Button>

        <div className="flex items-center gap-3 text-[12px] text-ink-3">
          <span className="h-px flex-1 bg-line" />
          <span>atau login untuk +20 poin</span>
          <span className="h-px flex-1 bg-line" />
        </div>

        {/* Form Login Simulasi Opsional */}
        <form onSubmit={handleLogin} className="card space-y-3.5 p-4">
          <h3 className="font-heading text-[15px] font-semibold text-deep">Login Akun Warga</h3>

          <div>
            <label htmlFor="gate-warga-name" className="mb-1 block text-[13px] font-medium text-deep">
              Nama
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
            <label htmlFor="gate-warga-email" className="mb-1 block text-[13px] font-medium text-deep">
              Email (simulasi)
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

          <Button type="submit" variant="secondary" block icon={<LogIn size={16} />}>
            Masuk dengan Akun
          </Button>
        </form>
      </div>
    </Screen>
  );
}
