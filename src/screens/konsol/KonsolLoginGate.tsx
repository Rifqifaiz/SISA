import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, Eye, KeyRound, LogIn, ShieldCheck } from 'lucide-react';
import { DemoBanner } from '../../components/DemoBanner';
import { Logo } from '../../components/Logo';
import { Button } from '../../components/Button';
import { cx } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';

/** Pintu masuk khusus Permukaan 3: Konsol Operator & Verifikator Farmasi SISA (+ Akses Baca Dinkes/BPOM). */
export default function KonsolLoginGate() {
  const { loginKonsol, showToast } = useSisa();
  const [role, setRole] = useState<'verifikator' | 'regulator'>('verifikator');

  // Kredensial simulasi Verifikator Farmasi SISA
  const [verName, setVerName] = useState('Dionisio Ariel (Verifikator Farmasi)');
  const [verEmail, setVerEmail] = useState('verifikator.farmasi@sisa.id');
  const [verCode, setVerCode] = useState('SISA-VER-2027');

  // Kredensial simulasi Akses Baca Dinkes / BPOM
  const [regName, setRegName] = useState('Tim Pengawas Mutu & Distribusi');
  const [regOrg, setRegOrg] = useState('Dinas Kesehatan Kota Depok / BBPOM (Simulasi)');
  const [regCode, setRegCode] = useState('READ-BPOM-2027');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (role === 'verifikator') {
      loginKonsol({
        role: 'verifikator',
        name: verName,
        email: verEmail,
        organization: 'Tim Farmasi SISA',
      });
      showToast('Masuk Konsol Operator sebagai Verifikator Farmasi SISA');
    } else {
      loginKonsol({
        role: 'regulator',
        name: regName,
        email: 'pengawas@dinkes-bpom.contoh.id',
        organization: regOrg,
      });
      showToast('Masuk sebagai Akses Baca Dinkes / BPOM (Read-Only)');
    }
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

        <div className="card overflow-hidden">
          <div className="bg-gradient-to-r from-deep to-mid p-5 text-white">
            <div className="flex items-center gap-3">
              <Logo size={42} variant="glass" />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.7px] text-light">
                  3 · Konsol Internal &amp; Regulator
                </p>
                <h1 className="font-heading text-[18px] font-bold leading-snug">
                  Login Konsol Operator &amp; Verifikator SISA
                </h1>
              </div>
            </div>
            <p className="mt-2 text-[12px] text-white/85">
              Pilih jenis akses: Verifikator Farmasi SISA (akses penuh operasional) atau Akses Baca Dinkes/BPOM
              (read-only sinyal dini anonim).
            </p>
          </div>

          <div className="p-5">
            {/* Switcher 2 jenis login di Permukaan 3 */}
            <div role="tablist" aria-label="Pilih tipe akses konsol" className="grid grid-cols-2 gap-1.5 rounded-btn bg-tint p-1">
              <button
                type="button"
                role="tab"
                aria-selected={role === 'verifikator'}
                onClick={() => setRole('verifikator')}
                className={cx(
                  'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-input px-2 text-[12px] font-semibold transition',
                  role === 'verifikator' ? 'bg-card text-deep shadow-card' : 'text-ink-2',
                )}
              >
                <ShieldCheck size={15} className="text-mid" aria-hidden="true" />
                Verifikator SISA
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={role === 'regulator'}
                onClick={() => setRole('regulator')}
                className={cx(
                  'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-input px-2 text-[12px] font-semibold transition',
                  role === 'regulator' ? 'bg-card text-deep shadow-card' : 'text-ink-2',
                )}
              >
                <Eye size={15} className="text-mid" aria-hidden="true" />
                Akses Baca BPOM/Dinkes
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div className="flex items-center gap-2 rounded-input bg-surface px-3 py-2 text-[12px] text-ink-2">
                <KeyRound size={14} className="shrink-0 text-mid" aria-hidden="true" />
                <span>Kredensial demo sudah diisi otomatis · klik tombol Masuk di bawah.</span>
              </div>

              {role === 'verifikator' ? (
                <>
                  <div>
                    <label htmlFor="k-ver-name" className="mb-1 block text-[12px] font-semibold text-deep">
                      Nama Verifikator Farmasi
                    </label>
                    <input
                      id="k-ver-name"
                      type="text"
                      required
                      value={verName}
                      onChange={(e) => setVerName(e.target.value)}
                      className="input"
                    />
                  </div>
                  <div>
                    <label htmlFor="k-ver-email" className="mb-1 block text-[12px] font-semibold text-deep">
                      Email Tim SISA
                    </label>
                    <input
                      id="k-ver-email"
                      type="email"
                      required
                      value={verEmail}
                      onChange={(e) => setVerEmail(e.target.value)}
                      className="input"
                    />
                  </div>
                  <div>
                    <label htmlFor="k-ver-code" className="mb-1 block text-[12px] font-semibold text-deep">
                      Kode Otorisasi Verifikator
                    </label>
                    <input
                      id="k-ver-code"
                      type="password"
                      required
                      value={verCode}
                      onChange={(e) => setVerCode(e.target.value)}
                      className="input font-mono"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label htmlFor="k-reg-org" className="mb-1 block text-[12px] font-semibold text-deep">
                      Instansi Regulator
                    </label>
                    <input
                      id="k-reg-org"
                      type="text"
                      required
                      value={regOrg}
                      onChange={(e) => setRegOrg(e.target.value)}
                      className="input"
                    />
                  </div>
                  <div>
                    <label htmlFor="k-reg-name" className="mb-1 block text-[12px] font-semibold text-deep">
                      Unit / Petugas Pembaca
                    </label>
                    <input
                      id="k-reg-name"
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="input"
                    />
                  </div>
                  <div>
                    <label htmlFor="k-reg-code" className="mb-1 block text-[12px] font-semibold text-deep">
                      Token Akses Baca (Read-Only)
                    </label>
                    <input
                      id="k-reg-code"
                      type="password"
                      required
                      value={regCode}
                      onChange={(e) => setRegCode(e.target.value)}
                      className="input font-mono"
                    />
                  </div>
                </>
              )}

              <Button type="submit" variant="gradient" block icon={<LogIn size={17} />}>
                {role === 'verifikator'
                  ? 'Masuk sebagai Verifikator Farmasi SISA'
                  : 'Masuk sebagai Akses Baca Dinkes / BPOM'}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
