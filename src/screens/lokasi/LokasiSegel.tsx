import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Pause, Play, RotateCcw, Scale, Timer } from 'lucide-react';
import { Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { COMPARTMENTS, type Compartment, type SealedBag } from '../../types';
import { cx, fmtKg, formatStopwatch, parseDecimalInput } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';
import { LokasiHeader } from './LokasiLayout';

export default function LokasiSegel() {
  const { activeLocationCode, suggestNextSealNumber, createSealedBag, showToast } = useSisa();
  const [searchParams] = useSearchParams();
  const nav = useNavigate();

  const initialComp = (searchParams.get('komp') as Compartment) || 'A';
  const validInitial: Compartment = ['A', 'B', 'C'].includes(initialComp) ? initialComp : 'A';

  const [compartment, setCompartment] = useState<Compartment>(validInitial);
  const [sealNumber, setSealNumber] = useState(() => suggestNextSealNumber(activeLocationCode, validInitial));
  const [weightInput, setWeightInput] = useState('2.4');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [running, setRunning] = useState(true);
  const [savedBag, setSavedBag] = useState<SealedBag | null>(null);
  const [weightError, setWeightError] = useState<string | null>(null);

  useEffect(() => {
    setSealNumber(suggestNextSealNumber(activeLocationCode, compartment));
  }, [activeLocationCode, compartment, suggestNextSealNumber]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    setWeightError(null);
    const weight = parseDecimalInput(weightInput);
    if (!Number.isFinite(weight) || weight <= 0 || weight > 50) {
      setWeightError('Masukkan berat valid antara 0,1 sampai 50 kg.');
      return;
    }

    const duration = Math.max(1, elapsedSec);
    const bag = createSealedBag({
      pointCode: activeLocationCode,
      compartment,
      sealNumber,
      weightKg: weight,
      durationSeconds: duration,
    });

    setRunning(false);
    setSavedBag(bag);
    showToast(`Segel ${bag.sealNumber} tersimpan (${duration} detik)`);
  };

  const resetForNext = () => {
    setSavedBag(null);
    setElapsedSec(0);
    setRunning(true);
    setWeightInput('');
  };

  const underTarget = elapsedSec < 60;

  return (
    <Screen nav="lokasi" header={<LokasiHeader />}>
      <div className="space-y-4 px-4 pb-6 pt-4">
        {/* Stopwatch Target < 60 detik */}
        <section
          className={cx(
            'card flex items-center justify-between gap-3 px-4 py-3',
            underTarget ? 'border-ok/35 bg-compC-bg/45' : 'border-warn/50 bg-warn-bg',
          )}
        >
          <div className="flex items-center gap-3">
            <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-input text-white', underTarget ? 'bg-ok' : 'bg-warn')}>
              <Timer size={20} aria-hidden="true" />
            </span>
            <div>
              <p className="font-mono text-[22px] font-bold leading-6 text-deep">{formatStopwatch(elapsedSec)}</p>
              <p className={cx('text-[12px] font-semibold', underTarget ? 'text-ok' : 'text-warn')}>
                {underTarget ? 'Target < 60 detik ✓' : 'Melebihi 60 detik'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              aria-label={running ? 'Jeda stopwatch' : 'Mulai stopwatch'}
              className="grid h-10 w-10 place-items-center rounded-full border border-line bg-card text-deep hover:bg-tint"
            >
              {running ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setElapsedSec(0);
                setRunning(true);
              }}
              aria-label="Reset stopwatch"
              className="grid h-10 w-10 place-items-center rounded-full border border-line bg-card text-deep hover:bg-tint"
            >
              <RotateCcw size={15} aria-hidden="true" />
            </button>
          </div>
        </section>

        {savedBag ? (
          <section className="card space-y-4 p-5 text-center animate-pop">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-compC-bg text-ok">
              <CheckCircle2 size={30} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-heading text-h1 text-deep">Segel Tersimpan</h2>
              <p className="mt-1 text-small text-ink-2">
                Selesai dalam <b className="text-ok">{savedBag.durationSeconds} detik</b>
              </p>
            </div>
            <div className="divide-y divide-line rounded-input border border-line bg-surface text-left text-[13px]">
              <div className="flex justify-between px-3.5 py-2.5">
                <span className="text-ink-2">Nomor segel</span>
                <span className="font-mono font-bold text-deep">{savedBag.sealNumber}</span>
              </div>
              <div className="flex justify-between px-3.5 py-2.5">
                <span className="text-ink-2">Kompartemen</span>
                <span className="font-semibold text-deep">Kompartemen {savedBag.compartment}</span>
              </div>
              <div className="flex justify-between px-3.5 py-2.5">
                <span className="text-ink-2">Berat lokasi</span>
                <span className="font-bold text-mid">{fmtKg(savedBag.locationWeightKg, 1)}</span>
              </div>
            </div>

            <div className="space-y-2">
              <Button variant="gradient" block icon={<ArrowRight size={17} />} onClick={() => nav('/lokasi/serah')}>
                Lanjut Serah Terima
              </Button>
              <Button variant="secondary" size="sm" block onClick={resetForNext}>
                Segel kantong lain
              </Button>
            </div>
          </section>
        ) : (
          <form onSubmit={handleSave} className="card space-y-4 p-4">
            <h2 className="font-heading text-[16px] font-semibold text-deep">Segel &amp; Timbang</h2>

            <fieldset>
              <legend className="mb-1.5 text-[13px] font-medium text-deep">1. Kantong</legend>
              <div className="grid grid-cols-3 gap-2">
                {(['A', 'B', 'C'] as Compartment[]).map((key) => {
                  const comp = COMPARTMENTS[key];
                  const active = compartment === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCompartment(key)}
                      aria-pressed={active}
                      className={cx(
                        'flex min-h-[68px] flex-col items-center justify-center rounded-input border-2 p-2 transition',
                        active ? 'shadow-card' : 'border-line bg-surface opacity-80',
                      )}
                      style={active ? { borderColor: comp.color, backgroundColor: comp.softBg } : undefined}
                    >
                      <span
                        className="grid h-7 w-7 place-items-center rounded-full font-heading text-[13px] font-bold text-white"
                        style={{ backgroundColor: comp.color }}
                      >
                        {key}
                      </span>
                      <span className="mt-1 text-[11.5px] font-semibold text-deep">
                        {key === 'A' ? 'B3 Khusus' : key === 'B' ? 'Obat Lain' : 'Dus/Brosur'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <label htmlFor="seal-number" className="mb-1 block text-[13px] font-medium text-deep">
                2. Nomor segel
              </label>
              <input
                id="seal-number"
                type="text"
                required
                value={sealNumber}
                onChange={(e) => setSealNumber(e.target.value.toUpperCase())}
                className="input font-mono font-semibold"
              />
            </div>

            <div>
              <label htmlFor="bag-weight" className="mb-1 block text-[13px] font-medium text-deep">
                3. Berat timbangan gantung (kg)
              </label>
              <div className="relative">
                <input
                  id="bag-weight"
                  type="text"
                  inputMode="decimal"
                  required
                  value={weightInput}
                  onChange={(e) => {
                    setWeightInput(e.target.value);
                    setWeightError(null);
                  }}
                  placeholder="2,4"
                  aria-invalid={Boolean(weightError)}
                  className="input pr-12 font-heading text-[18px] font-bold"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-small font-semibold text-ink-2">
                  kg
                </span>
              </div>
              {weightError && (
                <p role="alert" className="mt-1 text-[12px] font-medium text-compA">
                  {weightError}
                </p>
              )}
            </div>

            <Button type="submit" variant="gradient" block icon={<Scale size={18} />}>
              Simpan
            </Button>
          </form>
        )}
      </div>
    </Screen>
  );
}
