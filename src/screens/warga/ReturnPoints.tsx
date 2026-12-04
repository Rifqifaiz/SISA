import { Clock, MapPin, Navigation, Recycle } from 'lucide-react';
import { Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { RETURN_POINTS, isOpenNow } from '../../data/pharmacies';
import { cx, fmtNum } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';
import { WargaHeader } from './shared';

/** Ilustrasi peta (bukan peta asli). */
function MapIllustration() {
  return (
    <div className="relative h-44 overflow-hidden rounded-card bg-tint" role="img" aria-label="Ilustrasi peta apotek mitra (bukan peta asli)">
      <svg viewBox="0 0 350 176" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        <rect width="350" height="176" fill="#E8F5F3" />
        <rect x="18" y="22" width="70" height="44" rx="8" fill="#C9F3EA" />
        <rect x="232" y="102" width="96" height="56" rx="8" fill="#C9F3EA" />
        <rect x="120" y="120" width="60" height="40" rx="8" fill="#C9F3EA" />
        <path d="M0 96 C80 90 140 70 210 76 S320 96 350 88" stroke="#FFFFFF" strokeWidth="14" fill="none" />
        <path d="M190 0 C186 60 200 120 186 176" stroke="#FFFFFF" strokeWidth="12" fill="none" />
        <path d="M0 150 C60 140 100 120 130 100" stroke="#FFFFFF" strokeWidth="8" fill="none" />
        <path d="M260 0 C250 40 270 60 300 76" stroke="#FFFFFF" strokeWidth="8" fill="none" />
        <path d="M30 0 L60 176" stroke="#A8E8DB" strokeWidth="4" strokeDasharray="6 6" fill="none" />
      </svg>
      {RETURN_POINTS.map((p, i) => (
        <span
          key={p.id}
          className={cx(
            'absolute grid h-7 w-7 -translate-x-1/2 -translate-y-full place-items-center rounded-full rounded-bl-none text-[12px] font-bold shadow-card',
            i === 0 ? 'bg-deep text-white' : 'bg-mid text-white',
          )}
          style={{ left: `${p.x}%`, top: `${p.y + 10}%`, transform: 'translate(-50%, -100%) rotate(-45deg)' }}
        >
          <span style={{ transform: 'rotate(45deg)' }}>{i + 1}</span>
        </span>
      ))}
      <span className="absolute left-[46%] top-[62%] grid h-5 w-5 place-items-center rounded-full bg-card shadow-card" aria-hidden>
        <span className="h-2.5 w-2.5 rounded-full bg-light ring-4 ring-tint-2" />
      </span>
      <span className="absolute bottom-2 right-2 rounded-full bg-card/90 px-2 py-0.5 text-[11px] text-ink-2">Ilustrasi, bukan peta asli</span>
    </div>
  );
}

export default function ReturnPoints() {
  const { showToast } = useSisa();
  const now = new Date();
  return (
    <Screen nav="warga" header={<WargaHeader subtitle="Kembalikan sisa obat ke apotek mitra, jangan dibuang." />}>
      <div className="space-y-4 px-5 pb-6 pt-4">
        <h1 className="text-h1 text-deep">Cara mengembalikan sisa</h1>
        <ol className="card space-y-3 p-4">
          {[
            'Bawa obat sisa beserta kemasannya. Tidak perlu dikeluarkan dari blister.',
            'Serahkan ke apoteker di drop box apotek mitra.',
            'Apoteker memilah menurut risiko dan mencatat tanpa nama atau nomor telepon.',
          ].map((t, i) => (
            <li key={t} className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-mid text-small font-semibold text-white">{i + 1}</span>
              <span className="text-small text-ink">{t}</span>
            </li>
          ))}
        </ol>

        <MapIllustration />

        <h2 className="text-h2 text-deep">Apotek mitra terdekat</h2>
        <div className="space-y-3">
          {RETURN_POINTS.map((p, i) => {
            const open = isOpenNow(p, now);
            return (
              <article key={p.id} className="card p-4">
                <div className="flex items-start gap-3">
                  <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full text-small font-bold text-white', i === 0 ? 'bg-deep' : 'bg-mid')}>
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-body font-semibold text-ink">{p.name}</h3>
                    <p className="flex items-center gap-1 text-small text-ink-2">
                      <MapPin size={13} /> {p.area} · {fmtNum(p.distanceKm, 1)} km
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-small text-ink-2">
                      <Clock size={13} /> {p.hours}
                      <span className={cx('ml-1 rounded-full px-2 text-[11px] font-medium leading-5', open ? 'bg-tint-2 text-deep' : 'bg-surface text-ink-2')}>
                        {open ? 'Buka' : 'Tutup'}
                      </span>
                    </p>
                  </div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  block
                  className="mt-3"
                  icon={<Navigation size={16} />}
                  onClick={() => showToast(`Simulasi: petunjuk arah ke ${p.name}`)}
                >
                  Petunjuk arah (simulasi)
                </Button>
              </article>
            );
          })}
        </div>

        <div className="flex gap-3 rounded-card bg-tint p-4">
          <Recycle size={18} className="mt-0.5 shrink-0 text-mid" />
          <p className="text-small text-ink-2">Blister kosong juga bisa disetor ke apotek atau bank sampah untuk jalur OLAH.</p>
        </div>
      </div>
    </Screen>
  );
}
