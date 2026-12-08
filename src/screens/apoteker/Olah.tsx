import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Droplets, Gift, Recycle } from 'lucide-react';
import { AppHeader, PillarChip, Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { OlahFlow } from '../../components/OlahFlow';
import { OWN_PHARMACY } from '../../data/pharmacies';
import { cx, fmtKg, parseDecimal } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';
import type { BlisterSource, OlahEntry } from '../../types';

/** Perkiraan berat satu lembar blister kosong (kg) bila diinput per lembar. */
const KG_PER_SHEET = 0.004;

export default function Olah() {
  const nav = useNavigate();
  const { addEntry, showToast } = useSisa();
  const [unit, setUnit] = useState<'kg' | 'lembar'>('kg');
  const [value, setValue] = useState('');
  const [source, setSource] = useState<BlisterSource>('Warga langsung');

  const n = parseDecimal(value);
  const valid = Number.isFinite(n) && n > 0 && (unit === 'kg' ? n <= 100 : Number.isInteger(n) && n <= 5000);
  const weightKg = valid ? (unit === 'kg' ? n : Math.round(n * KG_PER_SHEET * 1000) / 1000) : 0;
  const aluMinKg = Math.round(weightKg * 0.1 * 1000) / 1000;
  const aluMaxKg = Math.round(weightKg * 0.12 * 1000) / 1000;
  const pvcMinKg = Math.round(weightKg * 0.88 * 1000) / 1000;
  const pvcMaxKg = Math.round(weightKg * 0.9 * 1000) / 1000;

  const save = (withQrPoin = false) => {
    if (!valid) return;
    const id = `u-${Date.now()}`;
    const e: OlahEntry = {
      id,
      pillar: 'OLAH',
      date: new Date().toISOString(),
      region: OWN_PHARMACY.region,
      kecamatan: OWN_PHARMACY.kecamatan,
      pharmacyId: OWN_PHARMACY.id,
      pharmacyName: OWN_PHARMACY.name,
      weightKg,
      sheets: unit === 'lembar' ? n : null,
      source,
    };
    addEntry(e);
    showToast(`Tercatat · ${fmtKg(weightKg)} blister → OLAH`);
    nav(withQrPoin ? `/apoteker/riwayat/${id}?qrpoin=1` : '/apoteker');
  };

  return (
    <Screen
      header={<AppHeader title="Setor Blister Kosong" chip={<PillarChip pillar="OLAH" />} back="/apoteker" />}
      footer={
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" disabled={!valid} icon={<Gift size={17} />} onClick={() => save(true)}>
            Catat + QR Poin
          </Button>
          <Button disabled={!valid} icon={<Recycle size={18} />} onClick={() => save(false)}>
            Catat
          </Button>
        </div>
      }
    >
      <div className="space-y-4 px-5 py-5">
        <p className="text-body text-ink-2">
          Blister kosong rumah tangga dikumpulkan di apotek atau bank sampah, lalu diserahkan ke mitra pengolah berizin.
        </p>

        <section className="card space-y-4 p-4">
          <div role="radiogroup" aria-label="Satuan" className="grid grid-cols-2 gap-1 rounded-btn bg-tint p-1">
            {(['kg', 'lembar'] as const).map((u) => (
              <button
                key={u}
                type="button"
                role="radio"
                aria-checked={unit === u}
                onClick={() => {
                  setUnit(u);
                  setValue('');
                }}
                className={cx(
                  'h-11 rounded-input text-[14px] font-semibold transition duration-200',
                  unit === u ? 'bg-card text-mid shadow-card' : 'text-ink-2',
                )}
              >
                {u === 'kg' ? 'Berat (kg)' : 'Jumlah lembar'}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="berat" className="mb-1.5 block text-label text-ink-2">
              {unit === 'kg' ? 'Berat blister kosong' : 'Jumlah lembar blister kosong'}
            </label>
            <div className="relative">
              <input
                id="berat"
                inputMode={unit === 'kg' ? 'decimal' : 'numeric'}
                value={value}
                placeholder={unit === 'kg' ? '0,4' : '25'}
                onChange={(e) => setValue(e.target.value.replace(unit === 'kg' ? /[^0-9.,]/g : /[^0-9]/g, '').slice(0, 6))}
                className="input h-14 pr-20 text-[22px] font-semibold text-deep"
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-body text-ink-2">
                {unit === 'kg' ? 'kg' : 'lembar'}
              </span>
            </div>
            {unit === 'lembar' && valid && (
              <p className="mt-1.5 text-small text-ink-2">≈ {fmtKg(weightKg, 3)} (perkiraan 4 g per lembar)</p>
            )}
          </div>

          <div>
            <p className="mb-1.5 text-label text-ink-2">Sumber</p>
            <div className="grid grid-cols-2 gap-2">
              {(['Warga langsung', 'Bank sampah'] as BlisterSource[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={source === s}
                  onClick={() => setSource(s)}
                  className={cx(
                    'h-12 rounded-btn border-[1.5px] text-[14px] font-medium transition duration-200',
                    source === s ? 'border-mid bg-mid text-white' : 'border-line bg-card text-ink active:bg-tint',
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {valid && (
            <div className="space-y-2 rounded-input border border-line bg-surface p-3">
              <p className="text-label text-ink-2">Perkiraan fraksi material dari {fmtKg(weightKg, 3)}</p>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-input bg-card p-2.5">
                  <p className="flex items-center gap-1 text-[11px] font-medium text-ink-2">
                    <Droplets size={13} className="text-mid" /> Aluminium (±10–12%)
                  </p>
                  <p className="mt-0.5 text-small font-bold text-deep">
                    {fmtKg(aluMinKg, 3)} – {fmtKg(aluMaxKg, 3)}
                  </p>
                  <p className="text-[11px] text-ink-2">umpan sintesis tawas lab</p>
                </div>
                <div className="rounded-input bg-card p-2.5">
                  <p className="flex items-center gap-1 text-[11px] font-medium text-ink-2">
                    <Recycle size={13} className="text-mid" /> Plastik PVC (±88–90%)
                  </p>
                  <p className="mt-0.5 text-small font-bold text-deep">
                    {fmtKg(pvcMinKg, 3)} – {fmtKg(pvcMaxKg, 3)}
                  </p>
                  <p className="text-[11px] text-ink-2">ke pendaur ulang polimer</p>
                </div>
              </div>
              <p className="text-[11px] text-ink-2">
                Basis ±10–12% Al dalam blister utuh (Agarwal dkk., 2020); skala lab dan mutu tawas belum memenuhi seluruh SNI (masih dioptimasi).
              </p>
            </div>
          )}
        </section>

        <OlahFlow />
      </div>
    </Screen>
  );
}
