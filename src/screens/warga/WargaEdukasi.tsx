import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  BellPlus,
  CalendarPlus,
  Droplets,
  Layers,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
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
    showToast(`Berkas kalender (.ics) untuk ${drugName.trim()} diunduh`);
  };

  return (
    <Screen nav="warga" header={<WargaHeader subtitle="Edukasi digital pasif AMR & pengingat mandiri" />}>
      <div className="space-y-3.5 px-4 pb-6 pt-3.5">
        {/* Sub-tab: Edukasi AMR vs Pengingat Mandiri */}
        <div role="tablist" aria-label="Menu Edukasi dan Pengingat" className="grid grid-cols-2 gap-1.5 rounded-btn bg-tint p-1">
          <button
            type="button"
            role="tab"
            aria-selected={section === 'edukasi'}
            onClick={() => setSection('edukasi')}
            className={cx(
              'min-h-[44px] rounded-input px-2 text-[12px] font-semibold transition',
              section === 'edukasi' ? 'bg-card text-deep shadow-card' : 'text-ink-2',
            )}
          >
            Edukasi AMR &amp; Pilah
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'pengingat'}
            onClick={() => setSection('pengingat')}
            className={cx(
              'min-h-[44px] rounded-input px-2 text-[12px] font-semibold transition',
              section === 'pengingat' ? 'bg-card text-deep shadow-card' : 'text-ink-2',
            )}
          >
            Pengingat Mandiri (.ics)
          </button>
        </div>

        {section === 'edukasi' ? (
          <div className="space-y-3">
            {/* Data Pendukung Utama */}
            <section className="rounded-card bg-deep p-4 text-white shadow-card">
              <div className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-input bg-compA text-white">
                  <AlertTriangle size={22} aria-hidden="true" />
                </span>
                <div>
                  <p className="font-heading text-[26px] font-bold leading-8 text-light">41,0%</p>
                  <p className="mt-0.5 text-[13px] font-semibold">
                    pengguna antibiotik oral di Indonesia memperolehnya tanpa resep dokter
                  </p>
                  <p className="mt-1 text-[11px] text-white/75">
                    Sumber: Survei Kesehatan Indonesia (SKI 2023), Kemenkes RI 2024.
                  </p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/15 pt-3 text-[11px]">
                <div className="rounded-input bg-white/10 p-2">
                  <p className="font-heading text-[14px] font-bold text-light">610 ng/L</p>
                  <p className="text-white/80">Parasetamol di muara Angke, Teluk Jakarta (Koagouw dkk., 2021)</p>
                </div>
                <div className="rounded-input bg-white/10 p-2">
                  <p className="font-heading text-[14px] font-bold text-light">24 dari 65</p>
                  <p className="text-white/80">Residu antibiotik terdeteksi di Waduk Cirata (Ariyani dkk., 2024)</p>
                </div>
              </div>
            </section>

            {/* Kartu 1: Bahaya AMR */}
            <article className="card space-y-2 p-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-input bg-compA-bg text-compA">
                  <ShieldAlert size={19} aria-hidden="true" />
                </span>
                <h2 className="font-heading text-[15px] font-semibold text-deep">
                  Bahaya Resistensi Antimikroba (AMR)
                </h2>
              </div>
              <p className="text-small text-ink-2">
                Antibiotik sisa yang disimpan untuk dipakai ulang tanpa resep atau dibuang sembarangan memicu bakteri
                menjadi kebal. Infeksi ringan pun bisa menjadi sulit diobati.
              </p>
              <ul className="list-disc space-y-1 pl-4 text-[12px] text-ink">
                <li>Habiskan antibiotik sesuai anjuran tenaga kesehatan.</li>
                <li>Jangan menyimpan sisa antibiotik sebagai cadangan obat di rumah.</li>
              </ul>
            </article>

            {/* Kartu 2: Larangan Buang ke Sampah & Saluran Air */}
            <article className="card space-y-2 p-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-input bg-compB-bg text-mid">
                  <Droplets size={19} aria-hidden="true" />
                </span>
                <h2 className="font-heading text-[15px] font-semibold text-deep">
                  Mengapa Tidak Boleh ke Tempat Sampah &amp; Saluran Air?
                </h2>
              </div>
              <div className="space-y-1.5 text-[12px] text-ink-2">
                <p className="flex items-start gap-2">
                  <Trash2 size={15} className="mt-0.5 shrink-0 text-compA" aria-hidden="true" />
                  <span>
                    <b>Tempat sampah rumah:</b> kemasan obat kedaluwarsa berisiko dipungut dan bocor kembali ke pasar
                    gelap atau mencemari air lindi TPA.
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <Droplets size={15} className="mt-0.5 shrink-0 text-mid" aria-hidden="true" />
                  <span>
                    <b>Toilet / wastafel:</b> instalasi air limbah rumah tangga tidak menyaring molekul obat sehingga
                    residu aktif langsung masuk ke sungai dan perairan.
                  </span>
                </p>
              </div>
            </article>

            {/* Kartu 3: Cara Memilah di Dropbox */}
            <article className="card space-y-2.5 p-4">
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-input bg-compC-bg text-ok">
                  <Layers size={19} aria-hidden="true" />
                </span>
                <h2 className="font-heading text-[15px] font-semibold text-deep">Cara Memilah di Dropbox SISA</h2>
              </div>
              <div className="space-y-1.5 text-[12px]">
                {(['A', 'B', 'C'] as const).map((k) => {
                  const c = COMPARTMENTS[k];
                  return (
                    <div key={k} className="flex items-start gap-2 rounded-input bg-surface p-2.5">
                      <span
                        className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full font-heading text-[11px] font-bold text-white"
                        style={{ backgroundColor: c.color }}
                      >
                        {k}
                      </span>
                      <div>
                        <p className="font-semibold text-deep">{c.shortName}</p>
                        <p className="text-[11px] text-ink-2">{c.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>

            <Button
              variant="secondary"
              block
              icon={<BellPlus size={16} />}
              onClick={() => setSection('pengingat')}
            >
              Buat Pengingat Minum Obat Mandiri (.ics)
            </Button>
          </div>
        ) : (
          /* ==================== PENGINGAT MANDIRI (.ICS) ==================== */
          <section className="card space-y-3.5 p-4">
            <div className="flex items-start gap-2.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-input bg-tint-2 text-mid">
                <CalendarPlus size={20} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-heading text-[16px] font-semibold text-deep">Pengingat Minum Obat Mandiri</h2>
                <p className="text-[12px] text-ink-2">
                  Dibuat langsung di peramban tanpa login. Berkas <b>.ics</b> dapat diimpor ke Google Calendar, Apple
                  Calendar, atau Outlook.
                </p>
              </div>
            </div>

            <form onSubmit={handleDownloadIcs} className="space-y-3">
              <div>
                <label htmlFor="rem-drug" className="mb-1 block text-[12px] font-semibold text-deep">
                  Nama obat
                </label>
                <input
                  id="rem-drug"
                  name="drugName"
                  type="text"
                  required
                  value={drugName}
                  onChange={(e) => setDrugName(e.target.value)}
                  placeholder="Contoh: Amoksisilin 500 mg"
                  className="input"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="rem-time" className="mb-1 block text-[12px] font-semibold text-deep">
                    Jam minum pertama
                  </label>
                  <input
                    id="rem-time"
                    name="firstTime"
                    type="time"
                    required
                    value={firstTime}
                    onChange={(e) => setFirstTime(e.target.value)}
                    className="input"
                  />
                </div>
                <div>
                  <label htmlFor="rem-days" className="mb-1 block text-[12px] font-semibold text-deep">
                    Lama hari
                  </label>
                  <input
                    id="rem-days"
                    name="days"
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
                <legend className="mb-1.5 text-[12px] font-semibold text-deep">Frekuensi per hari</legend>
                <div className="grid grid-cols-3 gap-2">
                  {([1, 2, 3] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFreqPerDay(f)}
                      aria-pressed={freqPerDay === f}
                      className={cx(
                        'min-h-[44px] rounded-input border text-[13px] font-semibold transition',
                        freqPerDay === f
                          ? 'border-mid bg-mid text-white'
                          : 'border-line bg-surface text-deep hover:bg-tint',
                      )}
                    >
                      {f}× sehari
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="rounded-input bg-tint/65 p-3 text-[12px] text-ink-2">
                Total <b className="text-deep">{days * freqPerDay} pengingat</b> akan dibuat selama{' '}
                <b className="text-deep">{days} hari</b> mulai pukul <b className="text-deep">{firstTime}</b>. Tidak ada
                data pribadi yang dikirim ke server.
              </div>

              <Button type="submit" variant="gradient" block icon={<CalendarPlus size={17} />}>
                Unduh file kalender (.ics)
              </Button>
            </form>
          </section>
        )}
      </div>
    </Screen>
  );
}
