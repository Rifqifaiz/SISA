import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, LogIn } from 'lucide-react';
import { Logo } from '../../components/Logo';
import { Button } from '../../components/Button';
import { useSisa } from '../../store/SisaContext';

/** Pintu masuk khusus Permukaan 4: Portal Klien PBF (ringkas & profesional). */
export default function PbfLoginGate() {
  const { loginPbf, showToast } = useSisa();
  const [companyName, setCompanyName] = useState('PBF Mitra Cabang Depok');
  const [apjName, setApjName] = useState('apt. Hendra Wijaya, S.Farm.');
  const [email, setEmail] = useState('hendra.apj@pbfmitra-depok.id');
  const [contractCode, setContractCode] = useState('PBF-DPK-2027');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    loginPbf({ companyName, apjName, email, contractCode });
    showToast(`Masuk Portal PBF: ${companyName}`);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-8">
        <Link
          to="/peran"
          className="mb-4 inline-flex min-h-[40px] items-center gap-1 self-start rounded-full px-2 text-[13px] font-semibold text-mid hover:bg-tint"
        >
          <ChevronLeft size={18} aria-hidden="true" />
          Kembali
        </Link>

        <div className="card overflow-hidden border-deep/15 shadow-lift">
          <div className="flex items-center gap-3 bg-deep p-5 text-white">
            <Logo size={42} variant="glass" />
            <div>
              <h1 className="font-heading text-[18px] font-bold">Portal PBF</h1>
              <p className="text-[12.5px] text-white/80">Paket ABSO Terkelola · Klien B2B</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5 p-5">
            <div>
              <label htmlFor="pbf-company" className="mb-1 block text-[13px] font-medium text-deep">
                Cabang PBF
              </label>
              <input
                id="pbf-company"
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="input"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="pbf-apj" className="mb-1 block text-[13px] font-medium text-deep">
                  Nama APJ / Kepala Cabang
                </label>
                <input
                  id="pbf-apj"
                  type="text"
                  required
                  value={apjName}
                  onChange={(e) => setApjName(e.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label htmlFor="pbf-contract" className="mb-1 block text-[13px] font-medium text-deep">
                  Kode Kontrak
                </label>
                <input
                  id="pbf-contract"
                  type="password"
                  required
                  value={contractCode}
                  onChange={(e) => setContractCode(e.target.value)}
                  className="input font-mono"
                />
              </div>
            </div>

            <div>
              <label htmlFor="pbf-email" className="mb-1 block text-[13px] font-medium text-deep">
                Email Korporat (simulasi)
              </label>
              <input
                id="pbf-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
              />
            </div>

            <Button type="submit" variant="dark" block icon={<LogIn size={17} />}>
              Masuk Portal PBF
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
