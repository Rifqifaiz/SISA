import { useState, type FormEvent } from 'react';
import { LogIn, Store } from 'lucide-react';
import { AppHeader, Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { DROPBOX_POINTS } from '../../data/dropboxPoints';
import { useSisa } from '../../store/SisaContext';

/** Pintu masuk khusus Permukaan 2: Aplikasi Lokasi (ringkas & bersih). */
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
      setPinError('Masukkan 4 digit PIN (contoh: 0412).');
      return;
    }
    const point = DROPBOX_POINTS.find((p) => p.code === pointCode) ?? DROPBOX_POINTS[0];
    loginLokasi({ staffName, pointCode, pinCode });
    showToast(`Login berhasil: ${point.name}`);
  };

  return (
    <Screen header={<AppHeader title="Aplikasi Lokasi" subtitle="Apotek & Klinik Kampus" back="/peran" roleSwitch={false} />}>
      <div className="space-y-4 px-4 py-6">
        <div className="flex items-center gap-3 px-1">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-card bg-deep text-light">
            <Store size={22} aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-heading text-[18px] font-bold text-deep">Login Petugas Lokasi</h2>
            <p className="text-[13px] text-ink-2">Segel &amp; timbang kantong (&lt; 1 menit).</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-3.5 p-4">
          <div>
            <label htmlFor="lok-point" className="mb-1 block text-[13px] font-medium text-deep">
              Lokasi Dropbox
            </label>
            <select id="lok-point" value={pointCode} onChange={(e) => setPointCode(e.target.value)} className="input">
              {DROPBOX_POINTS.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name} · {p.code}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="lok-staff" className="mb-1 block text-[13px] font-medium text-deep">
              Nama Petugas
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
            <label htmlFor="lok-pin" className="mb-1 block text-[13px] font-medium text-deep">
              PIN Titik (4 digit)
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
      </div>
    </Screen>
  );
}
