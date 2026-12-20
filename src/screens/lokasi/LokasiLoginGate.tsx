import { useState, type FormEvent } from 'react';
import { KeyRound, LogIn, ShieldCheck, Store } from 'lucide-react';
import { AppHeader, Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { DROPBOX_POINTS } from '../../data/dropboxPoints';
import { useSisa } from '../../store/SisaContext';

/** Pintu masuk khusus Permukaan 2: Aplikasi Lokasi (TTK / Apoteker Tuan Rumah). */
export default function LokasiLoginGate() {
  const { activeLocationCode, loginLokasi, showToast } = useSisa();
  const [pointCode, setPointCode] = useState(activeLocationCode || '#00412');
  const [staffName, setStaffName] = useState('apt. Dimas Pratama, S.Farm.');
  const [pinCode, setPinCode] = useState('0412');
  const [pinError, setPinError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPinError(null);
    if (pinCode.trim().length < 4) {
      setPinError('Masukkan 4 digit PIN titik lokasi (contoh simulasi: 0412).');
      return;
    }
    const point = DROPBOX_POINTS.find((p) => p.code === pointCode) ?? DROPBOX_POINTS[0];
    loginLokasi({ staffName, pointCode, pinCode });
    showToast(`Login berhasil: ${point.name} (${point.code})`);
  };

  return (
    <Screen
      header={
        <AppHeader
          title="Login Aplikasi Lokasi"
          subtitle="Permukaan 2 · Apotek & Klinik Kampus"
          back="/peran"
          roleSwitch={false}
        />
      }
    >
      <div className="space-y-4 px-4 py-5">
        <section className="rounded-card bg-deep p-4 text-white shadow-card">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-input bg-white/15 text-light">
              <Store size={22} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.6px] text-light">
                2 · Portal Tuan Rumah Dropbox
              </p>
              <h2 className="font-heading text-[16px] font-bold">Akses Petugas TTK / Apoteker</h2>
            </div>
          </div>
          <p className="mt-2.5 text-[12px] leading-5 text-white/85">
            Khusus petugas lokasi mitra untuk memantau isi kotak A/B/C, menyegel &amp; menimbang kantong (&lt; 1 menit),
            dan tanda tangan serah terima B3.
          </p>
        </section>

        <form onSubmit={handleSubmit} className="card space-y-3.5 p-4">
          <div className="flex items-center gap-2 text-[12px] font-medium text-mid">
            <KeyRound size={15} aria-hidden="true" />
            <span>Kredensial simulasi sudah terisi — tinggal klik Masuk.</span>
          </div>

          <div>
            <label htmlFor="lok-point" className="mb-1 block text-[12px] font-semibold text-deep">
              Titik Apotek / Klinik Kampus
            </label>
            <select
              id="lok-point"
              value={pointCode}
              onChange={(e) => setPointCode(e.target.value)}
              className="input"
            >
              {DROPBOX_POINTS.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name} · Titik {p.code}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="lok-staff" className="mb-1 block text-[12px] font-semibold text-deep">
              Nama Petugas (TTK / Apoteker)
            </label>
            <input
              id="lok-staff"
              type="text"
              required
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              className="input"
            />
          </div>

          <div>
            <label htmlFor="lok-pin" className="mb-1 block text-[12px] font-semibold text-deep">
              PIN Akses Titik Dropbox (4 digit)
            </label>
            <input
              id="lok-pin"
              type="password"
              inputMode="numeric"
              required
              value={pinCode}
              onChange={(e) => {
                setPinCode(e.target.value);
                setPinError(null);
              }}
              aria-invalid={Boolean(pinError)}
              className="input font-mono tracking-[4px]"
            />
            {pinError && (
              <p role="alert" className="mt-1 text-[12px] font-medium text-compA">
                {pinError}
              </p>
            )}
          </div>

          <Button type="submit" variant="gradient" block icon={<LogIn size={17} />}>
            Masuk Aplikasi Lokasi
          </Button>
        </form>

        <div className="flex items-start gap-2 rounded-card border border-line bg-tint/60 p-3 text-[11px] text-deep">
          <ShieldCheck size={15} className="mt-0.5 shrink-0 text-mid" aria-hidden="true" />
          <span>
            Sesi Aplikasi Lokasi terpisah dari Web Warga, Konsol Operator, dan Portal PBF. Nol beban edukasi manual di
            meja apotek.
          </span>
        </div>
      </div>
    </Screen>
  );
}
