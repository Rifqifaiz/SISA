import {
  Box,
  Compass,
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
 * Header lokasi diletakkan rapi di atas iframe agar tidak bertumpuk dengan kartu bawaan Google Maps.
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

  return (
    <div className="space-y-3">
      {/* Switcher Mode Tampilan Peta */}
      <div className="grid grid-cols-3 gap-1 rounded-btn bg-tint p-1" role="tablist" aria-label="Mode tampilan peta">
        {(
          [
            ['satelit', 'Satelit', Satellite],
            ['peta', 'Peta Jalan', MapIcon],
            ['semua', '10 Pin', Layers],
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
                'inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-input px-2 text-[12px] font-semibold transition',
                active ? 'bg-card text-deep shadow-card' : 'text-ink-2 hover:text-deep',
              )}
            >
              <Icon size={14} className={active ? 'text-mid' : undefined} aria-hidden="true" />
              <span>{label}</span>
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
        <div className="overflow-hidden rounded-card border border-line bg-card shadow-card">
          {/* Bar judul di atas iframe — bebas tumpang tindih dengan UI Google Maps */}
          <div className="flex items-center justify-between gap-2 bg-deep px-3.5 py-2 text-white">
            <div className="min-w-0">
              <p className="truncate font-heading text-[13px] font-semibold">
                {selected.name} · <span className="font-mono text-light">{selected.code}</span>
              </p>
              <p className="text-[10.5px] text-white/80">
                {viewMode === 'satelit' ? 'Citra Satelit Google Maps' : 'Peta Jalan Google Maps'} · Zoom {zoom}×
              </p>
            </div>
            <button
              type="button"
              onClick={onLocateClick}
              disabled={locating}
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full bg-white/15 px-2.5 text-[11px] font-semibold text-white hover:bg-white/25 disabled:opacity-50"
            >
              <LocateFixed size={12} className="text-light" aria-hidden="true" />
              {locating ? 'Mencari…' : userLocation ? 'GPS aktif' : 'Jarak saya'}
            </button>
          </div>

          <iframe
            key={`${selected.code}-${viewMode}-${zoom}`}
            src={embedSrc}
            title={`Gambaran Google Maps lokasi ${selected.name} (${selected.code})`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="block h-[240px] w-full border-0 bg-surface"
          />

          {/* Kontrol tingkat kedekatan zoom */}
          <div className="flex items-center justify-between gap-2 border-t border-line bg-surface px-3 py-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-2">
              <ZoomIn size={13} className="text-mid" aria-hidden="true" />
              Perdekat:
            </span>
            <div className="flex items-center gap-1" role="group" aria-label="Tingkat kedekatan gambaran lokasi">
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
                    'min-h-[34px] rounded-full px-3 text-[11px] font-semibold transition',
                    zoom === z ? 'bg-mid text-white' : 'bg-card text-ink-2 ring-1 ring-inset ring-line hover:bg-tint',
                  )}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Kartu Gambaran Lokasi Ringkas & Rapi */}
      <section className="card space-y-3 p-4">
        <div>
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
              {selected.open ? 'Buka' : 'Tutup'} · {selected.hours}
            </span>
            <span className="ml-auto text-[12px] font-bold text-mid">{fmtNum(selected.computedKm, 1)} km</span>
          </div>
          <h3 className="mt-1.5 font-heading text-[15px] font-semibold text-deep">{selected.name}</h3>
          <p className="text-[12px] text-ink-2">{selected.address}</p>
        </div>

        <div className="space-y-1.5 rounded-input bg-surface p-3 text-[12px] leading-[17px] text-ink-2">
          <p className="flex items-start gap-2">
            <Compass size={14} className="mt-0.5 shrink-0 text-mid" aria-hidden="true" />
            <span>
              <b className="text-deep">Patokan:</b> {selected.landmark}
            </span>
          </p>
          <p className="flex items-start gap-2">
            <Box size={14} className="mt-0.5 shrink-0 text-ok" aria-hidden="true" />
            <span>
              <b className="text-deep">Dropbox:</b> {selected.dropboxSpot}
            </span>
          </p>
          <p className="flex items-center gap-2 font-mono text-[11px] text-ink-3">
            <MapPin size={12} aria-hidden="true" />
            {selected.lat.toFixed(4)}, {selected.lng.toFixed(4)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onDepositHere(selected)}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-btn bg-sisa-grad px-4 text-[13px] font-semibold text-white shadow-card transition active:scale-[0.98]"
        >
          <QrCode size={16} aria-hidden="true" />
          Setor Obat Sisa di Titik Ini
        </button>

        <div className="grid grid-cols-2 gap-2">
          <a
            href={streetViewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-btn bg-deep px-3 text-[12px] font-semibold text-white transition hover:bg-mid-dark"
          >
            <Eye size={14} className="text-light" aria-hidden="true" />
            Street View 360°
          </a>
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-btn border border-mid bg-card px-3 text-[12px] font-semibold text-mid transition hover:bg-tint"
          >
            <Navigation size={14} aria-hidden="true" />
            Rute Google Maps
          </a>
        </div>
      </section>
    </div>
  );
}
