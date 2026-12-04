import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, Maximize2 } from 'lucide-react';
import type { ReturnPoint } from '../data/pharmacies';
import { cx, fmtNum } from '../lib/format';

export interface MapReturnPoint extends ReturnPoint {
  rank: number;
  computedKm: number;
  open: boolean;
}

interface RealMapProps {
  points: MapReturnPoint[];
  selectedId: string | null;
  userLocation: { lat: number; lng: number } | null;
  locating: boolean;
  onSelect: (id: string) => void;
  onLocateClick: () => void;
}

function createPinIcon(rank: number, active: boolean): L.DivIcon {
  const bg = active ? '#0B2B3C' : '#16697A';
  const size = active ? 32 : 28;
  const ring = active ? 'box-shadow:0 0 0 3px #A8E8DB,0 4px 10px rgba(11,43,60,.28);' : 'box-shadow:0 2px 6px rgba(11,43,60,.25);';
  return L.divIcon({
    className: 'sisa-map-pin',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:${bg};color:#fff;border:2px solid #fff;display:grid;place-items:center;font:700 12px/1 Poppins,sans-serif;${ring}"><span style="transform:rotate(45deg)">${rank}</span></div>`,
  });
}

function buildPopupElement(point: MapReturnPoint): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'sisa-popup';

  const title = document.createElement('p');
  title.className = 'font-semibold text-deep text-[13px] leading-snug';
  title.textContent = `${point.rank}. ${point.name}`;
  wrap.appendChild(title);

  const meta = document.createElement('p');
  meta.className = 'text-[11px] text-ink-2 mt-0.5';
  meta.textContent = `${point.area} · ${fmtNum(point.computedKm, 1)} km`;
  wrap.appendChild(meta);

  const hours = document.createElement('p');
  hours.className = 'text-[11px] text-ink-2 mt-0.5';
  hours.textContent = `${point.hours} · ${point.open ? 'Buka' : 'Tutup'}`;
  wrap.appendChild(hours);

  const link = document.createElement('a');
  link.href = `https://www.google.com/maps/dir/?api=1&destination=${point.lat},${point.lng}`;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.className = 'inline-block mt-1.5 text-[11px] font-semibold text-mid underline';
  link.textContent = 'Buka rute di Google Maps';
  wrap.appendChild(link);

  return wrap;
}

/** Peta interaktif OpenStreetMap (Leaflet) menampilkan titik apotek mitra dan lokasi pengguna. */
export function RealMap({ points, selectedId, userLocation, locating, onSelect, onLocateClick }: RealMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const userMarkerRef = useRef<L.CircleMarker | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    L.control.zoom({ position: 'topleft' }).addTo(map);

    const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [30, 30] });
    } else {
      map.setView([-6.375, 106.83], 13);
    }

    mapRef.current = map;

    return () => {
      markersRef.current.clear();
      userMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current.clear();

    points.forEach((p) => {
      const marker = L.marker([p.lat, p.lng], {
        icon: createPinIcon(p.rank, p.id === selectedId),
        zIndexOffset: p.id === selectedId ? 200 : 0,
      }).addTo(map);

      marker.bindPopup(() => buildPopupElement(p), { closeButton: false, offset: [0, -2] });
      marker.on('click', () => onSelectRef.current(p.id));
      markersRef.current.set(p.id, marker);
    });
  }, [points, selectedId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedId) return;
    const target = points.find((p) => p.id === selectedId);
    const marker = markersRef.current.get(selectedId);
    if (!target || !marker) return;

    map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 15), { duration: 0.5 });
    marker.openPopup();
  }, [selectedId, points]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    if (userLocation) {
      const um = L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 8,
        color: '#ffffff',
        weight: 3,
        fillColor: '#2563EB',
        fillOpacity: 1,
      })
        .bindPopup('Lokasi Anda saat ini')
        .addTo(map);
      userMarkerRef.current = um;

      const bounds = L.latLngBounds([
        [userLocation.lat, userLocation.lng],
        ...points.map((p): [number, number] => [p.lat, p.lng]),
      ]);
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 15 });
    }
  }, [userLocation, points]);

  const handleFitAll = () => {
    const map = mapRef.current;
    if (!map) return;
    const coords: [number, number][] = points.map((p) => [p.lat, p.lng]);
    if (userLocation) coords.push([userLocation.lat, userLocation.lng]);
    const bounds = L.latLngBounds(coords);
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [30, 30] });
    }
  };

  return (
    <div className="relative h-64 overflow-hidden rounded-card border border-line bg-tint shadow-card isolate">
      <div
        ref={containerRef}
        className="h-full w-full"
        aria-label="Peta interaktif lokasi apotek mitra SISA"
      />
      <div className="pointer-events-none absolute right-2 top-2 z-[500] flex flex-col gap-1.5">
        <button
          type="button"
          onClick={onLocateClick}
          disabled={locating}
          aria-label="Gunakan lokasi saya"
          className={cx(
            'pointer-events-auto inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-card/95 px-2.5 text-[11px] font-semibold text-deep shadow-card transition active:scale-[0.98] disabled:opacity-60',
            userLocation && 'border-mid bg-tint text-mid',
          )}
        >
          <LocateFixed size={13} />
          {locating ? 'Mencari…' : userLocation ? 'Lokasi aktif' : 'Lokasi saya'}
        </button>
        <button
          type="button"
          onClick={handleFitAll}
          aria-label="Tampilkan semua apotek di peta"
          className="pointer-events-auto inline-flex h-8 items-center gap-1.5 self-end rounded-full border border-line bg-card/95 px-2.5 text-[11px] font-medium text-ink-2 shadow-card transition active:scale-[0.98]"
        >
          <Maximize2 size={12} />
          Semua titik
        </button>
      </div>
    </div>
  );
}
