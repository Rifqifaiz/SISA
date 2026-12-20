import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Lock, Scale } from 'lucide-react';
import { Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { COMPARTMENTS, type Compartment } from '../../types';
import { DROPBOX_POINTS } from '../../data/dropboxPoints';
import { cx, fmtKg } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';
import { LokasiHeader } from './LokasiLayout';

export default function LokasiKotak() {
  const { activeLocationCode, pointFills, sealedBags, markCompartmentFull, showToast } = useSisa();
  const nav = useNavigate();

  const currentPoint = DROPBOX_POINTS.find((p) => p.code === activeLocationCode) ?? DROPBOX_POINTS[0];
  const fills = pointFills[activeLocationCode] ?? { A: 80, B: 60, C: 45 };
  const readyCount = sealedBags.filter((b) => b.pointCode === activeLocationCode && b.stage === 'siap_jemput').length;
  const recentLocBags = sealedBags.filter((b) => b.pointCode === activeLocationCode).slice(0, 2);

  return (
    <Screen nav="lokasi" header={<LokasiHeader />}>
      <div className="space-y-3.5 px-4 pb-6 pt-3.5">
        {/* Ringkasan status kotak fisik */}
        <section className="card flex items-center justify-between gap-3 p-3.5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.5px] text-ink-2">Status Dropbox Rangka Besi</p>
            <h2 className="mt-0.5 font-heading text-[16px] font-semibold text-deep">
              {currentPoint.name} ({currentPoint.code})
            </h2>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-2">
              <Lock size={12} className="text-ok" aria-hidden="true" />
              Lubang setor satu arah terkunci · {currentPoint.kitType}
            </p>
          </div>
          <div className="shrink-0 rounded-input bg-tint px-3 py-2 text-center">
            <p className="font-heading text-[18px] font-bold leading-5 text-deep">{readyCount}</p>
            <p className="text-[10px] font-medium text-ink-2">Siap jemput</p>
          </div>
        </section>

        {/* Tiga Bar Persentase Kompartemen A, B, C */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-[15px] font-semibold text-deep">Isi Kantong per Kompartemen</h2>
            <span className="text-[11px] text-ink-2">Tandai penuh untuk segel</span>
          </div>

          {(['A', 'B', 'C'] as Compartment[]).map((key) => {
            const comp = COMPARTMENTS[key];
            const pct = Math.min(100, Math.max(0, fills[key] ?? 0));
            const isFull = pct >= 100;
            const isNear = pct >= 80 && pct < 100;

            return (
              <article key={key} className="card space-y-2.5 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-input font-heading text-[15px] font-bold text-white"
                      style={{ backgroundColor: comp.color }}
                    >
                      {key}
                    </span>
                    <div>
                      <p className="text-[13px] font-semibold text-deep">{comp.shortName}</p>
                      <p className="text-[11px] text-ink-2">{comp.routeLabel}</p>
                    </div>
                  </div>
                  <span
                    className={cx(
                      'shrink-0 rounded-full px-2.5 py-0.5 font-heading text-[12px] font-bold',
                      isFull
                        ? 'bg-compA-bg text-compA'
                        : isNear
                          ? 'bg-warn-bg text-warn'
                          : 'bg-tint text-deep',
                    )}
                  >
                    {pct}%
                  </span>
                </div>

                {/* Progress bar */}
                <div
                  className="h-3 overflow-hidden rounded-full bg-surface ring-1 ring-inset ring-line"
                  role="progressbar"
                  aria-label={`Isi kompartemen ${key}`}
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: comp.color }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-2">
                    {isFull ? (
                      <>
                        <AlertCircle size={13} className="text-compA" aria-hidden="true" />
                        <b className="text-compA">Penuh — siap disegel</b>
                      </>
                    ) : isNear ? (
                      <>
                        <AlertCircle size={13} className="text-warn" aria-hidden="true" />
                        Hampir penuh
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={13} className="text-ok" aria-hidden="true" />
                        Kapasitas aman
                      </>
                    )}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {!isFull && (
                      <button
                        type="button"
                        onClick={() => {
                          markCompartmentFull(activeLocationCode, key);
                          showToast(`Kompartemen ${key} (${activeLocationCode}) ditandai penuh`);
                        }}
                        className="min-h-[38px] rounded-btn border border-line bg-surface px-3 text-[12px] font-semibold text-deep transition hover:bg-tint active:scale-95"
                      >
                        Tandai penuh
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => nav(`/lokasi/segel?komp=${key}`)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-btn px-3 text-[12px] font-semibold text-white transition active:scale-95"
                      style={{ backgroundColor: comp.color }}
                    >
                      <Scale size={13} aria-hidden="true" />
                      Segel
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {/* Pintasan Segel & Riwayat Singkat */}
        <Button
          variant="gradient"
          block
          icon={<ArrowRight size={17} />}
          onClick={() => nav('/lokasi/segel')}
        >
          Buka Form Segel &amp; Timbang (&lt; 1 Menit)
        </Button>

        {recentLocBags.length > 0 && (
          <section className="card p-3.5">
            <p className="text-[12px] font-semibold text-deep">Segel terakhir di titik ini</p>
            <div className="mt-2 divide-y divide-line/70">
              {recentLocBags.map((b) => (
                <div key={b.id} className="flex items-center justify-between py-2 text-[12px]">
                  <span className="font-mono font-semibold text-deep">{b.sealNumber}</span>
                  <span className="text-ink-2">
                    Komp. {b.compartment} · <b>{fmtKg(b.locationWeightKg, 1)}</b> · {b.durationSeconds} dtk
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </Screen>
  );
}
