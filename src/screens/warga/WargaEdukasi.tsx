import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  Droplets,
  Layers,
  ShieldAlert,
} from 'lucide-react';
import { Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { Disclosure } from '../../components/Disclosure';
import { COMPARTMENTS } from '../../types';
import { downloadStandaloneReminderIcs } from '../../lib/ics';
import { cx } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';
import { WargaHeader } from './WargaLayout';

export default function WargaEdukasi() {
  const { showToast } = useSisa();
  const [section, setSection] = useState<'edukasi' | 'pengingat'>('edukasi');

  // Form Pengingat Mandiri (.ics tanpa login)
  const [drugName, setDrugName] = useState('Amoksisilin 500 mg');
  const [firstTime, setFirstTime] = useState('07:00');
  const [freqPerDay, setFreqPerDay] = useState<1 | 2 | 3>(3);
  const [days, setDays] = useState(5);

  const handleDownloadIcs = (e: FormEvent) => {
    e.preventDefault();
    if (!drugName.trim()) {
      showToast('Isi nama obat terlebih dahulu', 'warn');
      return;
    }
    downloadStandaloneReminderIcs({
      drugName,
      firstDoseTime: firstTime,
      freqPerDay,
      days,
    });
    showToast(`Kalender (.ics) untuk ${drugName.trim()} diunduh`);
  };

  return (
    <Screen nav="warga" header={<WargaHeader subtitle="Edukasi & Pengingat" />}>
      <div className="space-y-4 px-4 pb-6 pt-4">
        <div role="tablist" aria-label="Edukasi dan Pengingat" className="grid grid-cols-2 gap-1.5 rounded-btn bg-tint p-1">
          <button
            type="button"
            role="tab"
            aria-selected={section === 'edukasi'}
            onClick={() => setSection('edukasi')}
            className={cx(
              'min-h-[44px] rounded-input px-2 text-[13px] font-semibold transition',
              section === 'edukasi' ? 'bg-card text-deep shadow-card' : 'text-ink-2',
            )}
          >
            Edukasi AMR
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'pengingat'}
            onClick={() => setSection('pengingat')}
            className={cx(
              'min-h-[44px] rounded-input px-2 text-[13px] font-semibold transition',
              section === 'pengingat' ? 'bg-card text-deep shadow-card' : 'text-ink-2',
            )}
          >
            Pengingat (.ics)
          </button>
        </div>

        {section === 'edukasi' ? (
          <div className="space-y-3">
            {/* Fakta Utama — singkat & mudah dicerna */}
            <section className="rounded-card bg-deep p-4 text-white shadow-card">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-input bg-compA text-white">
                  <AlertTriangle size={22} aria-hidden="true" />
                </span>
                <div>
                  <p className="font-heading text-[26px] font-bold leading-8 text-light">41,0%</p>
                  <p className="text-[13px] font-medium text-white/95">
                    pengguna antibiotik oral memperolehnya tanpa resep
                  </p>
                </div>
              </div>
              <p className="mt-2 text-[11.5px] text-white/70">SKI 2023 · Kemenkes RI 2024</p>
            </section>

            {/* 3 Menu Edukasi Lipat — ketuk untuk membaca lengkap */}
            <Disclosure
              defaultOpen
              title="Bahaya Resistensi Antimikroba (AMR)"
              subtitle="Mengapa sisa antibiotik berbahaya"
              icon={
                <span className="grid h-9 w-9 place-items-center rounded-input bg-compA-bg text-compA">
                  <ShieldAlert size={18} aria-hidden="true" />
                </span>
              }
            >
              <div className="space-y-2 text-[13px] leading-relaxed text-ink-2">
                <p>
                  Antibiotik sisa yang dipakai ulang tanpa resep atau dibuang sembarangan memicu bakteri menjadi kebal
                  sehingga infeksi ringan pun sulit diobati.
                </p>
                <ul className="list-disc space-y-1 pl-4 text-deep">
                  <li>Habiskan antibiotik sesuai anjuran tenaga kesehatan.</li>
                  <li>Jangan simpan sisa antibiotik sebagai cadangan di rumah.</li>
                </ul>
              </div>
            </Disclosure>

            <Disclosure
              title="Larangan ke Tempat Sampah & Air"
              subtitle="Risiko pencemaran & pasar gelap"
              icon={
                <span className="grid h-9 w-9 place-items-center rounded-input bg-compB-bg text-mid">
                  <Droplets size={18} aria-hidden="true" />
                </span>
              }
            >
              <div className="space-y-2.5 text-[13px] leading-relaxed text-ink-2">
                <p>
                  <b className="text-deep">Tempat sampah rumah:</b> kemasan obat berisiko dipungut kembali ke pasar
                  gelap atau mencemari air lindi TPA.
                </p>
                <p>
                  <b className="text-deep">Toilet / wastafel:</b> saluran rumah tangga tidak menyaring residu obat
                  sehingga mencemari sungai (terdeteksi 610 ng/L parasetamol di Teluk Jakarta &amp; 24 dari 65 sampel
                  residu antibiotik di Waduk Cirata).
                </p>
              </div>
            </Disclosure>

            <Disclosure
              title="Cara Memilah A / B / C"
              subtitle="Panduan ringkas 3 kompartemen"
              icon={
                <span className="grid h-9 w-9 place-items-center rounded-input bg-compC-bg text-ok">
                  <Layers size={18} aria-hidden="true" />
                </span>
              }
            >
              <div className="space-y-2 text-[12.5px]">
                {(['A', 'B', 'C'] as const).map((k) => {
                  const c = COMPARTMENTS[k];
                  return (
                    <div key={k} className="flex items-start gap-2.5 rounded-input bg-surface p-2.5">
                      <span
                        className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full font-heading text-[11px] font-bold text-white"
                        style={{ backgroundColor: c.color }}
                      >
                        {k}
                      </span>
                      <div>
                        <p className="font-semibold text-deep">{c.shortName}</p>
                        <p className="text-ink-2">{c.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Disclosure>
          </div>
        ) : (
          <form onSubmit={handleDownloadIcs} className="card space-y-3.5 p-4">
            <div>
              <h2 className="font-heading text-[16px] font-semibold text-deep">Pengingat Minum Obat</h2>
              <p className="text-[12.5px] text-ink-2">Tanpa login · Unduh jadwal ke kalender HP (.ics).</p>
            </div>

            <div>
              <label htmlFor="rem-drug" className="mb-1 block text-[13px] font-medium text-deep">
                Nama obat
              </label>
              <input
                id="rem-drug"
                type="text"
                required
                value={drugName}
                onChange={(e) => setDrugName(e.target.value)}
                placeholder="Amoksisilin 500 mg"
                className="input"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="rem-time" className="mb-1 block text-[13px] font-medium text-deep">
                  Jam mulai
                </label>
                <input
                  id="rem-time"
                  type="time"
                  required
                  value={firstTime}
                  onChange={(e) => setFirstTime(e.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label htmlFor="rem-days" className="mb-1 block text-[13px] font-medium text-deep">
                  Lama (hari)
                </label>
                <input
                  id="rem-days"
                  type="number"
                  min={1}
                  max={30}
                  required
                  value={days}
                  onChange={(e) => setDays(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                  className="input"
                />
              </div>
            </div>

            <fieldset>
              <legend className="mb-1.5 text-[13px] font-medium text-deep">Frekuensi</legend>
              <div className="grid grid-cols-3 gap-2">
                {([1, 2, 3] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFreqPerDay(f)}
                    aria-pressed={freqPerDay === f}
                    className={cx(
                      'min-h-[44px] rounded-input border text-[13px] font-semibold transition',
                      freqPerDay === f ? 'border-mid bg-mid text-white' : 'border-line bg-surface text-deep',
                    )}
                  >
                    {f}× / hari
                  </button>
                ))}
              </div>
            </fieldset>

            <Button type="submit" variant="gradient" block icon={<CalendarPlus size={17} />}>
              Unduh Kalender (.ics) · {days * freqPerDay} jadwal
            </Button>
          </form>
        )}
      </div>
    </Screen>
  );
}
