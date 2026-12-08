import { Link, useLocation } from 'react-router-dom';
import { CalendarPlus, Check, ChevronRight, Gift, Info, MapPin, Pill, PartyPopper } from 'lucide-react';
import { Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { PackIllustration } from '../../components/PackIllustration';
import { cx } from '../../lib/format';
import { downloadDoseCalendarIcs } from '../../lib/ics';
import { useSisa } from '../../store/SisaContext';
import { DOSE_TIMES, WargaHeader, useWargaPlan } from './shared';

export default function Reminder() {
  const plan = useWargaPlan();
  const { search } = useLocation();
  const { doses, toggleDose, showToast, pointsBalance, isCodeClaimed, claimPointToken } = useSisa();
  const taken = doses[plan.code] ?? [];
  const isTaken = (i: number) => Boolean(taken[i]);
  const takenCount = Array.from({ length: plan.total }, (_, i) => isTaken(i)).filter(Boolean).length;
  const pct = Math.round((takenCount / plan.total) * 100);
  const times = DOSE_TIMES[plan.freq] ?? DOSE_TIMES[3];
  const todayBase = (plan.dayIndex - 1) * plan.freq;
  const done = takenCount === plan.total;
  const base = `/warga/${plan.code}`;

  return (
    <Screen nav="warga" header={<WargaHeader subtitle="Tanpa instal · tanpa login · tanpa identitas" />}>
      <div className="space-y-4 px-5 pb-6 pt-4">
        {!plan.known && (
          <div className="flex gap-2 rounded-card bg-tint p-3 text-small text-ink-2">
            <Info size={16} className="mt-0.5 shrink-0 text-mid" />
            Kode tidak dikenali. Menampilkan contoh: Amoksisilin 3×1, 5 hari.
          </div>
        )}

        <section className="card p-4">
          <div className="flex items-center gap-3">
            <div className="grid h-16 w-20 shrink-0 place-items-center rounded-input bg-tint">
              <PackIllustration product={plan.product} className="h-14 w-[72px]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-label text-ink-2">Pengingat obat</p>
              <h1 className="text-h1 text-deep">{plan.product.active}</h1>
              <p className="text-small text-ink-2">
                {plan.product.name} · {plan.product.strength}
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full bg-tint px-3 py-1 text-label text-mid">{plan.freq}×1 sehari</span>
            <span className="rounded-full bg-tint px-3 py-1 text-label text-mid">{plan.days} hari</span>
            <span className="rounded-full bg-tint px-3 py-1 font-mono text-label text-ink-2">{plan.code}</span>
          </div>

          <div className="mt-4">
            <div className="flex items-baseline justify-between">
              <p className="text-h2 text-deep">
                Hari ke-{plan.dayIndex} dari {plan.days}
              </p>
              <p className="text-small text-ink-2">
                {takenCount}/{plan.total} dosis
              </p>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-tint" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-light transition-all duration-200" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </section>

        {done ? (
          <section className="flex items-center gap-3 rounded-card bg-sisa-grad p-4 text-white shadow-card">
            <PartyPopper size={26} className="shrink-0 text-light" />
            <p className="text-body font-medium">Terapi tuntas. Terima kasih sudah menghabiskan obat sesuai jadwal.</p>
          </section>
        ) : (
          <section className="flex items-center gap-3 rounded-card bg-deep p-4 text-white shadow-card">
            <span className="glass grid h-11 w-11 shrink-0 place-items-center rounded-full">
              <Pill size={22} className="text-light" />
            </span>
            <div>
              <p className="text-h2">Habiskan meski sudah merasa baik</p>
              <p className="text-small text-white/80">Minum sesuai jadwal sampai obat habis.</p>
            </div>
          </section>
        )}

        <section className="card p-4">
          <h2 className="text-h2 text-deep">Jadwal hari ini</h2>
          <p className="text-small text-ink-2">Ketuk untuk menandai dosis yang sudah diminum.</p>
          <div className="mt-3 grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(plan.freq, 3)}, minmax(0, 1fr))` }}>
            {times.map((t, i) => {
              const idx = todayBase + i;
              const on = isTaken(idx);
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleDose(plan.code, idx, plan.total)}
                  className={cx(
                    'flex min-h-[64px] flex-col items-center justify-center rounded-btn border-[1.5px] transition duration-200',
                    on ? 'border-mid bg-mid text-white' : 'border-line bg-card text-deep active:bg-tint',
                  )}
                >
                  <span className="text-[17px] font-semibold">{t}</span>
                  <span className={cx('flex items-center gap-1 text-label', on ? 'text-white' : 'text-ink-2')}>
                    {on ? (
                      <>
                        <Check size={14} strokeWidth={3} /> Sudah
                      </>
                    ) : (
                      '1 dosis'
                    )}
                  </span>
            </button>
              );
            })}
          </div>
          <Button
            variant="secondary"
            size="sm"
            block
            className="mt-3"
            icon={<CalendarPlus size={17} />}
            onClick={() => {
              downloadDoseCalendarIcs(plan, times);
              showToast('Jadwal alarm (.ics) diunduh ke HP/komputer');
            }}
          >
            Pasang alarm di Kalender HP (.ics)
          </Button>
        </section>

        <section className="card p-4">
          <h2 className="mb-3 text-h2 text-deep">Semua jadwal</h2>
          <div className="space-y-2">
            {Array.from({ length: plan.days }, (_, d) => (
              <div key={d} className="flex items-center gap-3">
                <span className={cx('w-14 shrink-0 text-small', d + 1 === plan.dayIndex ? 'font-semibold text-mid' : 'text-ink-2')}>
                  Hari {d + 1}
                </span>
                <div className="flex flex-1 flex-wrap gap-1.5">
                  {times.map((t, s) => {
                    const idx = d * plan.freq + s;
                    const on = isTaken(idx);
                    const future = d + 1 > plan.dayIndex;
                    return (
                      <button
                        key={t}
                        type="button"
                        disabled={future}
                        aria-label={`Hari ${d + 1} pukul ${t}${on ? ', sudah diminum' : ''}`}
                        onClick={() => toggleDose(plan.code, idx, plan.total)}
                        className={cx(
                          'grid h-11 w-11 place-items-center rounded-full border-[1.5px] text-[11px] font-medium transition duration-200 disabled:opacity-40',
                          on ? 'border-light bg-light text-deep' : 'border-line bg-card text-ink-2',
                        )}
                      >
                        {on ? <Check size={16} strokeWidth={3} /> : t.slice(0, 2)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        <Link to={`${base}/kembalikan${search}`} className="card flex items-center gap-3 p-4 active:shadow-lift">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-tint-2 text-mid">
            <MapPin size={22} />
          </span>
          <span className="flex-1">
            <span className="block text-body font-semibold text-ink">Masih ada sisa obat?</span>
            <span className="block text-small text-ink-2">Lihat cara mengembalikan ke apotek mitra</span>
          </span>
          <ChevronRight size={20} className="text-ink-3" />
        </Link>

        {done && !isCodeClaimed(`TERAPI-${plan.code}`) && (
          <section className="card flex items-center justify-between gap-3 border border-mid/30 bg-tint p-4">
            <div className="min-w-0">
              <p className="text-body font-semibold text-deep">Bonus +20 Poin SISA siap diklaim!</p>
              <p className="text-small text-ink-2">Apresiasi karena menuntaskan jadwal terapi obat sampai habis.</p>
            </div>
            <Button
              size="sm"
              onClick={() => {
                claimPointToken({
                  code: `TERAPI-${plan.code}`,
                  points: 20,
                  label: `Tuntas jadwal terapi ${plan.product.name} (${plan.code})`,
                  pillar: 'CEGAH',
                  date: new Date().toISOString(),
                });
                showToast('+20 Poin SISA berhasil diklaim!');
              }}
            >
              Klaim
            </Button>
          </section>
        )}

        <Link to={`${base}/poin${search}`} className="card flex items-center gap-3 p-4 active:shadow-lift">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sisa-grad text-white">
            <Gift size={21} />
          </span>
          <span className="flex-1">
            <span className="block text-body font-semibold text-ink">Poin SISA · {pointsBalance} poin</span>
            <span className="block text-small text-ink-2">Tukar konsultasi apoteker & tabungan bank sampah</span>
          </span>
          <ChevronRight size={20} className="text-ink-3" />
        </Link>
      </div>
    </Screen>
  );
}
