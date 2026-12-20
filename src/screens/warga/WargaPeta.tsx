import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, MapPin, Navigation, QrCode } from 'lucide-react';
import { Screen } from '../../components/Screen';
import { RealMap, type MapDropboxPoint } from '../../components/RealMap';
import { DROPBOX_POINTS, distanceKmBetween, isPointOpenNow } from '../../data/dropboxPoints';
import { cx, fmtNum } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';
import { WargaHeader } from './WargaLayout';

type FilterType = 'semua' | 'kampus' | 'apotek';

export default function WargaPeta() {
  const { scanDropboxPoint, showToast } = useSisa();
  const nav = useNavigate();
  const [filter, setFilter] = useState<FilterType>('semua');
  const [selectedCode, setSelectedCode] = useState<string | null>(DROPBOX_POINTS[0]?.code ?? null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const mapRef = useRef<HTMLDivElement | null>(null);

  const points: MapDropboxPoint[] = useMemo(() => {
    const now = new Date();
    const filtered = DROPBOX_POINTS.filter((p) => (filter === 'semua' ? true : p.type === filter));
    const mapped = filtered.map((p) => ({
      ...p,
      computedKm: userLocation ? distanceKmBetween(userLocation, p) : p.distanceKm,
      open: isPointOpenNow(p, now),
    }));
    mapped.sort((a, b) => a.computedKm - b.computedKm);
    return mapped.map((p, i) => ({ ...p, rank: i + 1 }));
  }, [filter, userLocation]);

  const handleLocate = () => {
    if (!('geolocation' in navigator)) {
      showToast('Peramban tidak mendukung geolokasi', 'warn');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        showToast('Jarak dihitung dari lokasi Anda');
      },
      () => {
        setLocating(false);
        showToast('Izin lokasi belum aktif · menampilkan area Depok & Jakarta Selatan');
      },
      { enableHighAccuracy: false, timeout: 7000 },
    );
  };

  return (
    <Screen nav="warga" header={<WargaHeader subtitle="Peta titik dropbox kampus & apotek terdekat" />}>
      <div className="space-y-3.5 px-4 pb-6 pt-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-heading text-[16px] font-semibold text-deep">10 Titik Dropbox Depok &amp; Jakarta</h2>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter jenis lokasi">
          {(
            [
              ['semua', `Semua (${DROPBOX_POINTS.length})`],
              ['kampus', 'Kampus (3)'],
              ['apotek', 'Apotek (7)'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              aria-pressed={filter === key}
              className={cx('chip', filter === key ? 'chip-on' : 'chip-off')}
            >
              {label}
            </button>
          ))}
        </div>

        <div ref={mapRef} className="space-y-1.5">
          <RealMap
            points={points}
            selectedCode={selectedCode}
            userLocation={userLocation}
            locating={locating}
            onSelect={setSelectedCode}
            onLocateClick={handleLocate}
          />
          <p className="text-[11px] text-ink-2">
            Peta OpenStreetMap · 7 apotek mitra + 3 titik kampus co-branding PBF (data simulasi).
          </p>
        </div>

        <div className="space-y-2.5">
          {points.map((p) => {
            const active = p.code === selectedCode;
            const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
            return (
              <article key={p.code} className={cx('card p-3.5 transition', active && 'ring-2 ring-mid')}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCode(p.code);
                    mapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                  }}
                  className="flex w-full items-start gap-3 text-left"
                >
                  <span
                    className={cx(
                      'grid h-8 w-8 shrink-0 place-items-center rounded-full font-heading text-[12px] font-bold text-white',
                      p.type === 'kampus' ? 'bg-mid-2' : 'bg-deep',
                    )}
                  >
                    {p.rank}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-[14px] font-semibold text-deep">{p.name}</h3>
                      <span className="rounded bg-tint px-1.5 py-0.5 font-mono text-[10px] font-semibold text-mid">
                        {p.code}
                      </span>
                    </div>
                    <p className="mt-0.5 flex items-center gap-1 text-[12px] text-ink-2">
                      <MapPin size={12} aria-hidden="true" />
                      {p.kecamatan}, {p.city} · {fmtNum(p.computedKm, 1)} km
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-ink-2">
                      <Clock size={12} aria-hidden="true" />
                      {p.hours}
                      <span
                        className={cx(
                          'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                          p.open ? 'bg-compC-bg text-ok' : 'bg-surface text-ink-2',
                        )}
                      >
                        {p.open ? 'Buka' : 'Tutup'}
                      </span>
                      <span className="rounded-full bg-tint px-2 py-0.5 text-[10px] font-medium text-mid">
                        {p.type === 'kampus' ? 'Kampus' : 'Apotek'}
                      </span>
                    </p>
                  </div>
                </button>

                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      scanDropboxPoint({ code: p.code, name: p.name, kecamatan: p.kecamatan });
                      showToast(`Titik ${p.code} (${p.name}) dipilih untuk setor`);
                      nav('/warga');
                    }}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-btn bg-mid px-2.5 text-[12px] font-semibold text-white transition active:scale-[0.98]"
                  >
                    <QrCode size={14} aria-hidden="true" />
                    Setor di sini
                  </button>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-btn border border-mid bg-card px-2.5 text-[12px] font-semibold text-mid transition hover:bg-tint"
                  >
                    <Navigation size={14} aria-hidden="true" />
                    Rute Maps
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </Screen>
  );
}
