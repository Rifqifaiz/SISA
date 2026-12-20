import {
  Box,
  Compass,
  ExternalLink,
  Eye,
  Layers,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  QrCode,
  Satellite,
  ZoomIn,
} from 'lucide-react';
import { RealMap, type MapDropboxPoint } from './RealMap';
import { cx, fmtNum } from '../lib/format';

export type GoogleViewMode = 'satelit' | 'peta' | 'semua';

interface GoogleLocationMapProps {
  points: MapDropboxPoint[];
  selected: MapDropboxPoint;
  viewMode: GoogleViewMode;
  zoom: number;
  userLocation: { lat: number; lng: number } | null;
  locating: boolean;
  onChangeViewMode: (mode: GoogleViewMode) => void;
  onChangeZoom: (zoom: number) => void;
  onSelectCode: (code: string) => void;
  onLocateClick: () => void;
  onDepositHere: (point: MapDropboxPoint) => void;
}

/**
 * Komponen Peta Google Maps interaktif (tanpa API key, siap GitHub Pages):
 * - Mode Satelit (t=h) menampilkan gambaran nyata gedung & jalan sekitar titik dropbox.
 * - Mode Peta Jalan (t=m) menampilkan peta Google Maps lengkap dengan POI sekitar.
 * - Mode Semua Pin menampilkan 10 titik sekaligus untuk pemilihan cepat di peta.
 * - Dilengkapi tombol Street View 360° dan Rute langsung ke Google Maps.
 */
export function GoogleLocationMap({
  points,
  selected,
  viewMode,
  zoom,
  userLocation,
  locating,
  onChangeViewMode,
  onChangeZoom,
  onSelectCode,
  onLocateClick,
  onDepositHere,
}: GoogleLocationMapProps) {
  const mapTypeParam = viewMode === 'satelit' ? 'h' : 'm';
  const embedSrc = `https://maps.google.com/maps?q=${selected.lat},${selected.lng}&ll=${selected.lat},${selected.lng}&z=${zoom}&t=${mapTypeParam}&hl=id&output=embed`;
  const streetViewUrl = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${selected.lat},${selected.lng}`;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lng}`;
  const openMapsUrl = `https://www.google.com/maps/search/?api=1&query=${selected.lat},${selected.lng}`;

  return (
    <div className="space-y-2.5">
      {/* Switcher Mode Tampilan Peta Google Maps */}
      <div className="grid grid-cols-3 gap-1 rounded-btn bg-tint p-1" role="tablist" aria-label="Mode tampilan peta">
        {(
          [
            ['satelit', 'Google Satelit', Satellite],
            ['peta', 'Google Maps', MapIcon],
            ['semua', 'Semua 10 Pin', Layers],
          ] as const
        ).map(([mode, label, Icon]) => {
          const active = viewMode === mode;
          return (
            <button
              key={mode}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeViewMode(mode)}
              className={cx(
                'inline-flex min-h-[40px] items-center justify-center gap-1 rounded-input px-1.5 text-[11px] font-semibold transition',
                active ? 'bg-card text-deep shadow-card' : 'text-ink-2 hover:text-deep',
              )}
            >
              <Icon size={13} className={active ? 'text-mid' : undefined} aria-hidden="true" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Viewport Peta */}
      {viewMode === 'semua' ? (
        <RealMap
          points={points}
          selectedCode={selected.code}
          userLocation={userLocation}
          locating={locating}
          onSelect={(code) => {
            onSelectCode(code);
            onChangeViewMode('satelit');
            onChangeZoom(18);
          }}
          onLocateClick={onLocateClick}
        />
      ) : (
        <div className="relative overflow-hidden rounded-card border border-line bg-tint shadow-card">
          <iframe
            key={`${selected.code}-${viewMode}-${zoom}`}
            src={embedSrc}
            title={`Gambaran Google Maps lokasi ${selected.name} (${selected.code})`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="block h-[250px] w-full border-0"
          />

          {/* Overlay badge lokasi aktif di pojok kiri atas */}
          <div className="pointer-events-none absolute left-2.5 top-2.5 max-w-[78%] rounded-btn bg-deep/90 px-2.5 py-1.5 text-white shadow-card backdrop-blur-sm">
            <p className="truncate font-heading text-[12px] font-semibold leading-tight">
              {selected.name} · <span className="font-mono text-light">{selected.code}</span>
            </p>
            <p className="text-[10px] text-white/80">
              {viewMode === 'satelit' ? 'Gambaran Satelit Google Maps' : 'Peta Jalan Google Maps'} · Zoom {zoom}×
            </p>
          </div>

          {/* Kontrol Zoom Fokus & Lokasi Saya di kanan bawah */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-line bg-card px-2.5 py-2">
            <div className="flex items-center gap-1" role="group" aria-label="Tingkat kedekatan gambaran lokasi">
              <ZoomIn size={13} className="mr-0.5 text-mid" aria-hidden="true" />
              {(
                [
                  [15, 'Kawasan'],
                  [17, 'Jalan'],
                  [19, 'Gedung'],
                ] as const
              ).map(([z, lbl]) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => onChangeZoom(z)}
                  aria-pressed={zoom === z}
                  className={cx(
                    'min-h-[32px] rounded-full px-2.5 text-[11px] font-semibold transition',
                    zoom === z ? 'bg-mid text-white' : 'bg-surface text-ink-2 hover:bg-tint',
                  )}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onLocateClick}
              disabled={locating}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-full border border-line bg-surface px-2.5 text-[11px] font-semibold text-deep hover:bg-tint disabled:opacity-50"
            >
              <LocateFixed size={12} className="text-mid" aria-hidden="true" />
              {locating ? 'Mencari…' : userLocation ? 'GPS aktif' : 'Hitung jarak'}
            </button>
          </div>
        </div>
      )}

      {/* Kartu Gambaran Lokasi Terpilih */}
      <section className="card space-y-2.5 border-mid/35 bg-gradient-to-br from-white to-tint/40 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded bg-deep px-1.5 py-0.5 font-mono text-[10px] font-bold text-light">
                {selected.code}
              </span>
              <span
                className={cx(
                  'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                  selected.open ? 'bg-compC-bg text-ok' : 'bg-surface text-ink-2',
                )}
              >
                {selected.open ? 'Buka sekarang' : 'Tutup'} · {selected.hours}
              </span>
            </div>
            <h3 className="mt-1 font-heading text-[15px] font-semibold text-deep">{selected.name}</h3>
            <p className="text-[12px] text-ink-2">
              {selected.address} · <b className="text-mid">{fmtNum(selected.computedKm, 1)} km</b>
            </p>
          </div>
        </div>

        {/* Patokan & Posisi Fisik Dropbox */}
        <div className="space-y-1.5 rounded-input bg-white/90 p-2.5 text-[11.5px] leading-[16px] text-ink-2 ring-1 ring-inset ring-line/70">
          <p className="flex items-start gap-1.5">
            <Compass size={13} className="mt-0.5 shrink-0 text-mid" aria-hidden="true" />
            <span>
              <b className="text-deep">Patokan lokasi:</b> {selected.landmark}
            </span>
          </p>
          <p className="flex items-start gap-1.5">
            <Box size={13} className="mt-0.5 shrink-0 text-ok" aria-hidden="true" />
            <span>
              <b className="text-deep">Posisi dropbox:</b> {selected.dropboxSpot}
            </span>
          </p>
          <p className="flex items-center gap-1.5 font-mono text-[10.5px] text-ink-3">
            <MapPin size={12} aria-hidden="true" />
            Koordinat Google Maps: {selected.lat.toFixed(4)}, {selected.lng.toFixed(4)}
          </p>
        </div>

        {/* Tombol Street View 360°, Rute Google Maps, & Setor */}
        <div className="grid grid-cols-2 gap-2">
          <a
            href={streetViewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-btn bg-deep px-2.5 text-[12px] font-semibold text-white transition hover:bg-mid-dark"
          >
            <Eye size={14} className="text-light" aria-hidden="true" />
            Street View 360°
          </a>
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-btn border border-mid bg-card px-2.5 text-[12px] font-semibold text-mid transition hover:bg-tint"
          >
            <Navigation size={14} aria-hidden="true" />
            Rute Google Maps
          </a>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onDepositHere(selected)}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-btn bg-sisa-grad px-2.5 text-[12px] font-semibold text-white shadow-card transition active:scale-[0.98]"
          >
            <QrCode size={14} aria-hidden="true" />
            Setor di titik ini
          </button>
          <a
            href={openMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-btn border border-line bg-surface px-2.5 text-[12px] font-semibold text-deep transition hover:bg-tint"
          >
            <ExternalLink size={13} aria-hidden="true" />
            Buka Google Maps
          </a>
        </div>
      </section>
    </div>
  );
}
