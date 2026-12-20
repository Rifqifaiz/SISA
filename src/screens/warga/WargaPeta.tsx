import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Eye, MapPin, Navigation, Satellite } from 'lucide-react';
import { Screen } from '../../components/Screen';
import { GoogleLocationMap, type GoogleViewMode } from '../../components/GoogleLocationMap';
import type { MapDropboxPoint } from '../../components/RealMap';
import { DROPBOX_POINTS, distanceKmBetween, isPointOpenNow } from '../../data/dropboxPoints';
import { cx, fmtNum } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';
import { WargaHeader } from './WargaLayout';

type FilterType = 'semua' | 'kampus' | 'apotek';

export default function WargaPeta() {
  const { scanDropboxPoint, showToast } = useSisa();
  const nav = useNavigate();
  const [filter, setFilter] = useState<FilterType>('semua');
  const [selectedCode, setSelectedCode] = useState<string>(DROPBOX_POINTS[0].code);
  const [viewMode, setViewMode] = useState<GoogleViewMode>('satelit');
  const [zoom, setZoom] = useState<number>(17);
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

  const selectedPoint = points.find((p) => p.code === selectedCode) ?? points[0];

  const handleSelectPoint = (code: string) => {
    const isSame = code === selectedCode;
    setSelectedCode(code);
    // Semakin ditekan ke titik lokasi, tampilkan gambaran satelit Google Maps lebih dekat (17 -> 19)
    setViewMode('satelit');
    setZoom((prev) => (isSame ? Math.min(19, prev + 2) : 18));
    mapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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

  const handleDepositHere = (point: MapDropboxPoint) => {
    scanDropboxPoint({ code: point.code, name: point.name, kecamatan: point.kecamatan });
    showToast(`Titik ${point.code} (${point.name}) dipilih untuk setor`);
    nav('/warga');
  };

  return (
    <Screen nav="warga" header={<WargaHeader subtitle="Peta Google Maps · ketuk titik untuk gambaran lokasi" />}>
      <div className="space-y-3.5 px-4 pb-6 pt-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-[16px] font-semibold text-deep">Peta Google Maps Titik Dropbox</h2>
            <p className="text-[11px] text-ink-2">
              Ketuk salah satu titik di bawah untuk memperdekat gambaran satelit &amp; Street View Google Maps.
            </p>
          </div>
        </div>

        {/* Filter Jenis Lokasi */}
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

        {/* Peta Google Maps + Gambaran Lokasi Terpilih */}
        {selectedPoint && (
          <div ref={mapRef}>
            <GoogleLocationMap
              points={points}
              selected={selectedPoint}
              viewMode={viewMode}
              zoom={zoom}
              userLocation={userLocation}
              locating={locating}
              onChangeViewMode={setViewMode}
              onChangeZoom={setZoom}
              onSelectCode={setSelectedCode}
              onLocateClick={handleLocate}
              onDepositHere={handleDepositHere}
            />
          </div>
        )}

        {/* Daftar 10 Titik Dropbox */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-[14px] font-semibold text-deep">Pilih Titik Lokasi ({points.length})</h3>
            <span className="text-[11px] text-ink-2">Ketuk untuk perdekat peta</span>
          </div>

          {points.map((p) => {
            const active = p.code === selectedPoint?.code;
            const streetViewUrl = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${p.lat},${p.lng}`;
            const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
            return (
              <article key={p.code} className={cx('card p-3.5 transition', active && 'border-mid ring-2 ring-mid/35')}>
                <button
                  type="button"
                  onClick={() => handleSelectPoint(p.code)}
                  className="flex w-full items-start gap-3 text-left"
                >
                  <span
                    className={cx(
                      'grid h-8 w-8 shrink-0 place-items-center rounded-full font-heading text-[12px] font-bold text-white',
                      active ? 'bg-mid' : p.type === 'kampus' ? 'bg-mid-2' : 'bg-deep',
                    )}
                  >
                    {p.rank}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h4 className="text-[14px] font-semibold text-deep">{p.name}</h4>
                      <span className="rounded bg-tint px-1.5 py-0.5 font-mono text-[10px] font-semibold text-mid">
                        {p.code}
                      </span>
                    </div>
                    <p className="mt-0.5 flex items-center gap-1 text-[12px] text-ink-2">
                      <MapPin size={12} aria-hidden="true" />
                      {p.kecamatan}, {p.city} · {fmtNum(p.computedKm, 1)} km
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-ink-2">{p.landmark}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-[11px] text-ink-2">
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

                <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSelectPoint(p.code)}
                    className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-btn bg-mid px-2 text-[11px] font-semibold text-white transition active:scale-[0.98]"
                  >
                    <Satellite size={13} aria-hidden="true" />
                    {active ? 'Perdekat +' : 'Gambaran'}
                  </button>
                  <a
                    href={streetViewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-btn border border-line bg-surface px-2 text-[11px] font-semibold text-deep transition hover:bg-tint"
                  >
                    <Eye size={13} className="text-mid" aria-hidden="true" />
                    Street View
                  </a>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-btn border border-mid bg-card px-2 text-[11px] font-semibold text-mid transition hover:bg-tint"
                  >
                    <Navigation size={13} aria-hidden="true" />
                    Rute
                  </a>
                </div>
              </article>
            );
          })}
        </section>
      </div>
    </Screen>
  );
}
