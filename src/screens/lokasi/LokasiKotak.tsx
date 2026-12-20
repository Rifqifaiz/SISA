import { useNavigate } from 'react-router-dom';
import { ArrowRight, Info, Scale } from 'lucide-react';
import { Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { Disclosure } from '../../components/Disclosure';
import { COMPARTMENTS, type Compartment } from '../../types';
import { cx, fmtKg } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';
import { LokasiHeader } from './LokasiLayout';

export default function LokasiKotak() {
  const { activeLocationCode, pointFills, sealedBags, markCompartmentFull, showToast } = useSisa();
  const nav = useNavigate();

  const fills = pointFills[activeLocationCode] ?? { A: 80, B: 60, C: 45 };
  const readyCount = sealedBags.filter((b) => b.pointCode === activeLocationCode && b.stage === 'siap_jemput').length;
  const recentLocBags = sealedBags.filter((b) => b.pointCode === activeLocationCode).slice(0, 4);

  return (
    <Screen nav="lokasi" header={<LokasiHeader />}>
      <div className="space-y-4 px-4 pb-6 pt-4">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="font-heading text-[16px] font-semibold text-deep">Isi Dropbox A / B / C</h2>
          <span className="rounded-full bg-tint px-2.5 py-0.5 text-[12px] font-semibold text-mid">
            {readyCount} siap jemput
          </span>
        </div>

        {/* Tiga Bar Persentase Kompartemen — bersih & langsung aksi */}
        <section className="space-y-3">
          {(['A', 'B', 'C'] as Compartment[]).map((key) => {
            const comp = COMPARTMENTS[key];
            const pct = Math.min(100, Math.max(0, fills[key] ?? 0));
            const isFull = pct >= 100;

            return (
              <article key={key} className="card space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-input font-heading text-[15px] font-bold text-white"
                      style={{ backgroundColor: comp.color }}
                    >
                      {key}
                    </span>
                    <div>
                      <p className="text-[14px] font-semibold text-deep">{comp.shortName}</p>
                      <p className="text-[12px] text-ink-2">{isFull ? 'Penuh · Siap disegel' : `${pct}% terisi`}</p>
                    </div>
                  </div>
                  <span
                    className={cx(
                      'shrink-0 rounded-full px-2.5 py-1 font-heading text-[13px] font-bold',
                      isFull ? 'bg-compA-bg text-compA' : 'bg-surface text-deep',
                    )}
                  >
                    {pct}%
                  </span>
                </div>

                <div
                  className="h-2.5 overflow-hidden rounded-full bg-surface"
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

                <div className="flex items-center justify-end gap-2">
                  {!isFull && (
                    <button
                      type="button"
                      onClick={() => {
                        markCompartmentFull(activeLocationCode, key);
                        showToast(`Kompartemen ${key} ditandai penuh`);
                      }}
                      className="min-h-[40px] rounded-btn border border-line bg-surface px-3.5 text-[12.5px] font-semibold text-deep transition hover:bg-tint"
                    >
                      Tandai penuh
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => nav(`/lokasi/segel?komp=${key}`)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-btn px-3.5 text-[12.5px] font-semibold text-white transition active:scale-95"
                    style={{ backgroundColor: comp.color }}
                  >
                    <Scale size={14} aria-hidden="true" />
                    Segel
                  </button>
                </div>
              </article>
            );
          })}
        </section>

        <Button variant="gradient" block icon={<ArrowRight size={17} />} onClick={() => nav('/lokasi/segel')}>
          Segel &amp; Timbang (&lt; 1 Menit)
        </Button>

        {/* Riwayat & Info Peran Apotek terlipat rapi */}
        {recentLocBags.length > 0 && (
          <Disclosure title="Segel terakhir di titik ini" badge={`${recentLocBags.length}`}>
            <div className="divide-y divide-line/70">
              {recentLocBags.map((b) => (
                <div key={b.id} className="flex items-center justify-between py-2.5 text-[13px]">
                  <span className="font-mono font-semibold text-deep">{b.sealNumber}</span>
                  <span className="text-ink-2">
                    Komp. {b.compartment} · <b className="text-deep">{fmtKg(b.locationWeightKg, 1)}</b>
                  </span>
                </div>
              ))}
            </div>
          </Disclosure>
        )}

        <Disclosure
          title="Peran Petugas Lokasi"
          subtitle="Nol beban edukasi manual"
          icon={<Info size={17} className="text-mid" aria-hidden="true" />}
        >
          <p className="text-[12.5px] leading-relaxed text-ink-2">
            Tidak ada pencatatan obat satu per satu atau edukasi manual di meja apotek. Petugas cukup menyegel dan
            menimbang kantong penuh (&lt; 1 menit) lalu tanda tangan serah terima.
          </p>
        </Disclosure>
      </div>
    </Screen>
  );
}
