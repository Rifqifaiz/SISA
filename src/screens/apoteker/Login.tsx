import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { AppHeader, Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { Logo } from '../../components/Logo';
import { OWN_PHARMACY } from '../../data/pharmacies';

export default function Login() {
  const nav = useNavigate();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    nav('/apoteker');
  };
  return (
    <Screen header={<AppHeader title="Masuk Apoteker / TTK" back="/peran" />}>
      <div className="px-5 py-6">
        <div className="card overflow-hidden">
          <div className="bg-sisa-grad p-5 text-white">
            <Logo size={48} variant="glass" />
            <p className="mt-4 text-h2">Apotek mitra SISA</p>
            <p className="mt-1 text-small text-white/80">Masuk untuk mencatat penyerahan dan pengembalian obat.</p>
          </div>
          <form onSubmit={submit} className="space-y-4 p-5">
            <div>
              <label htmlFor="kode" className="mb-1.5 block text-label text-ink-2">
                Kode apotek
              </label>
              <input id="kode" className="input font-medium tracking-[0.5px]" defaultValue={OWN_PHARMACY.id} />
            </div>
            <div>
              <label htmlFor="nama" className="mb-1.5 block text-label text-ink-2">
                Nama apotek
              </label>
              <input id="nama" className="input" defaultValue={`${OWN_PHARMACY.name}, ${OWN_PHARMACY.city}`} />
            </div>
            <div>
              <label htmlFor="pin" className="mb-1.5 block text-label text-ink-2">
                PIN
              </label>
              <input id="pin" type="password" inputMode="numeric" className="input tracking-[4px]" defaultValue="140226" />
            </div>
            <Button type="submit" block icon={<LogIn size={18} />}>
              Masuk
            </Button>
            <p className="text-center text-small text-ink-2">Prototipe: data terisi otomatis, tanpa validasi.</p>
          </form>
        </div>
      </div>
    </Screen>
  );
}
