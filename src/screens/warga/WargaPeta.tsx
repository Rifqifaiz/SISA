import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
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
    setViewMode('satelit');
    setZoom((prev) => (isSame ? Math.min(19, prev + 2) : 18));
    mapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleLocate = () => {
    if (!('geolocation' in navigator)) {
      showToast('Browser tidak mendukung geolokasi', 'warn');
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
        showToast('Menampilkan area Depok & Jakarta Selatan');
      },
      { enableHighAccuracy: false, timeout: 7000 },
    );
  };

  const handleDepositHere = (point: MapDropboxPoint) => {
    scanDropboxPoint({ code: point.code, name: point.name, kecamatan: point.kecamatan });
    showToast(`Titik ${point.code} dipilih`);
    nav('/warga');
  };

  return (
    <Screen nav="warga" header={<WargaHeader subtitle="Peta Lokasi Dropbox" />}>
      <div className="space-y-4 px-4 pb-6 pt-4">
        {/* Filter Jenis Lokasi */}
        <div className="flex gap-1.5" role="group" aria-label="Filter jenis lokasi">
          {(
            [
              ['semua', `Semua (${DROPBOX_POINTS.length})`],
              ['kampus', 'Kampus'],
              ['apotek', 'Apotek'],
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

        {/* Peta Google Maps + Gambaran Lokasi */}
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

        {/* Daftar Ringkas Titik Dropbox — ketuk untuk melihat peta & detail */}
        <section className="space-y-2">
          <h2 className="px-0.5 font-heading text-[15px] font-semibold text-deep">
            Daftar Titik ({points.length})
          </h2>

          <div className="card divide-y divide-line overflow-hidden">
            {points.map((p) => {
              const active = p.code === selectedPoint?.code;
              return (
                <button
                  key={p.code}
                  type="button"
                  onClick={() => handleSelectPoint(p.code)}
                  className={cx(
                    'flex min-h-[62px] w-full items-center gap-3 px-3.5 py-3 text-left transition hover:bg-surface',
                    active && 'bg-tint/60',
                  )}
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
                    <p className="truncate text-[14px] font-semibold text-deep">{p.name}</p>
                    <p className="text-[12px] text-ink-2">
                      {p.kecamatan} · {fmtNum(p.computedKm, 1)} km ·{' '}
                      <span className={p.open ? 'font-medium text-ok' : 'text-ink-3'}>
                        {p.open ? 'Buka' : 'Tutup'}
                      </span>
                    </p>
                  </div>
                  <ChevronRight size={17} className="shrink-0 text-ink-3" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </Screen>
  );
}
