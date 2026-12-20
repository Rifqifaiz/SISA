import {
  Box,
  Compass,
  Eye,
  Layers,
  LocateFixed,
  Map as MapIcon,
  Navigation,
  QrCode,
  Satellite,
  ZoomIn,
} from 'lucide-react';
import { RealMap, type MapDropboxPoint } from './RealMap';
import { Disclosure } from './Disclosure';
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

/** Peta Google Maps interaktif dengan kartu lokasi ringkas + detail lipat agar rapi. */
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
      {/* Mode Tampilan Peta */}
      <div className="grid grid-cols-3 gap-1 rounded-btn bg-tint p-1" role="tablist" aria-label="Mode peta">
        {(
          [
            ['satelit', 'Satelit', Satellite],
            ['peta', 'Peta', MapIcon],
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
                'inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-input px-2 text-[12.5px] font-semibold transition',
                active ? 'bg-card text-deep shadow-card' : 'text-ink-2',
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
          <div className="flex items-center justify-between gap-2 bg-deep px-3.5 py-2.5 text-white">
            <p className="truncate font-heading text-[13.5px] font-semibold">
              {selected.name} · <span className="font-mono text-light">{selected.code}</span>
            </p>
            <button
              type="button"
              onClick={onLocateClick}
              disabled={locating}
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full bg-white/15 px-2.5 text-[11.5px] font-semibold text-white hover:bg-white/25 disabled:opacity-50"
            >
              <LocateFixed size={12} className="text-light" aria-hidden="true" />
              {locating ? '…' : userLocation ? 'GPS ✓' : 'GPS'}
            </button>
          </div>

          <iframe
            key={`${selected.code}-${viewMode}-${zoom}`}
            src={embedSrc}
            title={`Lokasi Google Maps ${selected.name}`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="block h-[230px] w-full border-0 bg-surface"
          />

          <div className="flex items-center justify-between gap-2 border-t border-line bg-surface px-3 py-2">
            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-ink-2">
              <ZoomIn size={14} className="text-mid" aria-hidden="true" />
              Zoom
            </span>
            <div className="flex items-center gap-1">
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
                    'min-h-[34px] rounded-full px-3 text-[11.5px] font-semibold transition',
                    zoom === z ? 'bg-mid text-white' : 'bg-card text-ink-2 ring-1 ring-inset ring-line',
                  )}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Kartu Ringkas Titik Terpilih */}
      <section className="card space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-heading text-[15px] font-semibold text-deep">{selected.name}</h3>
            <p className="mt-0.5 text-[12.5px] text-ink-2">
              {selected.open ? 'Buka' : 'Tutup'} · {selected.hours} · <b>{fmtNum(selected.computedKm, 1)} km</b>
            </p>
          </div>
          <span className="shrink-0 rounded bg-deep px-2 py-0.5 font-mono text-[11px] font-bold text-light">
            {selected.code}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onDepositHere(selected)}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-btn bg-sisa-grad px-4 text-[13.5px] font-semibold text-white shadow-card transition active:scale-[0.98]"
        >
          <QrCode size={16} aria-hidden="true" />
          Setor di Titik Ini
        </button>

        {/* Detail alamat, patokan, Street View & Rute di dalam menu lipat */}
        <Disclosure title="Detail lokasi, Street View & rute" className="border-line/70 shadow-none">
          <div className="space-y-3 text-[12.5px] text-ink-2">
            <p>{selected.address}</p>
            <div className="space-y-1.5 rounded-input bg-surface p-3">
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
            </div>
            <div className="grid grid-cols-2 gap-2">
              <a
                href={streetViewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-btn bg-deep px-3 text-[12px] font-semibold text-white"
              >
                <Eye size={14} className="text-light" aria-hidden="true" />
                Street View
              </a>
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-btn border border-mid bg-card px-3 text-[12px] font-semibold text-mid"
              >
                <Navigation size={14} aria-hidden="true" />
                Rute Maps
              </a>
            </div>
          </div>
        </Disclosure>
      </section>
    </div>
  );
}
