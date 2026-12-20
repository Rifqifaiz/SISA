import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Building2, ChevronLeft, FileCheck2, KeyRound, LogIn } from 'lucide-react';
import { DemoBanner } from '../../components/DemoBanner';
import { Logo } from '../../components/Logo';
import { Button } from '../../components/Button';
import { useSisa } from '../../store/SisaContext';

/** Pintu masuk khusus Permukaan 4: Portal Klien PBF (Produk Utama B2B). */
export default function PbfLoginGate() {
  const { loginPbf, showToast } = useSisa();
  const [companyName, setCompanyName] = useState('PBF Mitra Cabang Depok');
  const [apjName, setApjName] = useState('apt. Hendra Wijaya, S.Farm.');
  const [email, setEmail] = useState('hendra.apj@pbfmitra-depok.id');
  const [contractCode, setContractCode] = useState('PBF-DPK-2027');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    loginPbf({ companyName, apjName, email, contractCode });
    showToast(`Login Portal PBF berhasil: ${companyName}`);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <DemoBanner wide />

      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-8">
        <Link
          to="/peran"
          className="mb-4 inline-flex min-h-[40px] items-center gap-1 self-start rounded-full px-2 text-[13px] font-semibold text-mid hover:bg-tint"
        >
          <ChevronLeft size={18} aria-hidden="true" />
          Kembali ke Pilih Peran
        </Link>

        <div className="card overflow-hidden border-deep/20 shadow-lift">
          <div className="bg-deep p-5 text-white">
            <div className="flex items-center gap-3">
              <Logo size={44} variant="glass" />
              <div>
                <p className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.8px] text-light">
                  <Building2 size={12} aria-hidden="true" />
                  4 · Portal Klien PBF (B2B Berbayar)
                </p>
                <h1 className="font-heading text-[19px] font-bold leading-snug">
                  Login Portal PBF · Paket ABSO Terkelola
                </h1>
              </div>
            </div>
            <p className="mt-2.5 text-[12px] leading-5 text-white/85">
              Akses khusus APJ, Kepala Cabang PBF, dan Tim ESG untuk memantau 10 titik aktif, chain of custody per
              segel, serta mengunduh Laporan Triwulan Program Maturitas BPOM.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5 p-5">
            <div className="flex items-center gap-2 rounded-input bg-tint/70 px-3 py-2 text-[12px] text-deep">
              <KeyRound size={14} className="shrink-0 text-mid" aria-hidden="true" />
              <span>Akun PBF fiktif simulasi sudah terisi — klik Masuk untuk membuka Portal PBF.</span>
            </div>

            <div>
              <label htmlFor="pbf-company" className="mb-1 block text-[12px] font-semibold text-deep">
                Nama PBF / Cabang (Fiktif)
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
                <label htmlFor="pbf-apj" className="mb-1 block text-[12px] font-semibold text-deep">
                  APJ / Kepala Cabang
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
                <label htmlFor="pbf-contract" className="mb-1 block text-[12px] font-semibold text-deep">
                  Kode Kontrak ABSO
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
              <label htmlFor="pbf-email" className="mb-1 block text-[12px] font-semibold text-deep">
                Email Korporat PBF (Simulasi)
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

            <p className="flex items-center justify-center gap-1.5 pt-1 text-center text-[11px] text-ink-2">
              <FileCheck2 size={13} className="text-mid" aria-hidden="true" />
              Sesi terenkripsi per kontrak cabang PBF (simulasi prototipe)
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
