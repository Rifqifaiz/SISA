import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Factory, Maximize2, Recycle, Route, Truck } from 'lucide-react';
import { DROPBOX_POINTS, distanceKmBetween } from '../data/dropboxPoints';
import { cx, fmtNum } from '../lib/format';
import type { DropboxPoint, MilkRunCluster } from '../types';
import { Disclosure } from './Disclosure';

export interface DisposalFacility {
  id: string;
  name: string;
  shortName: string;
  address: string;
  licenseNote: string;
  kind: 'b3' | 'paper';
  lat: number;
  lng: number;
}

/** Lokasi simulasi tujuan akhir pemusnahan B3 berizin & mitra daur ulang kertas. */
export const B3_FACILITY: DisposalFacility = {
  id: 'fac-b3',
  name: 'Fasilitas Pengelola Limbah B3 Berizin (Simulasi)',
  shortName: 'Pengelola Limbah B3 Berizin',
  address: 'Kawasan Industri Cileungsi / Klapanunggal, Kab. Bogor',
  licenseNote: 'Izin KLHK · Pengangkutan & pemusnahan sah Kantong A & B',
  kind: 'b3',
  lat: -6.4185,
  lng: 106.942,
};

export const PAPER_FACILITY: DisposalFacility = {
  id: 'fac-paper',
  name: 'Mitra Daur Ulang Kertas Depok (Simulasi)',
  shortName: 'Mitra Daur Ulang Kertas',
  address: 'Kawasan Cimanggis, Kota Depok',
  licenseNote: 'Jalur non-B3 · Pengolahan dus karton & brosur (Kantong C)',
  kind: 'paper',
  lat: -6.3865,
  lng: 106.8765,
};

interface RouteDefinition {
  clusterId: string;
  clusterName: string;
  shortLabel: string;
  color: string;
  stopCodes: string[];
  /** Titik belok koridor jalan utama menuju fasilitas B3 agar garis mengikuti jalur nyata. */
  corridorToB3: [number, number][];
}

const ROUTE_DEFS: RouteDefinition[] = [
  {
    clusterId: 'cls-depok-barat',
    clusterName: 'Klaster Depok Barat',
    shortLabel: 'Depok Barat',
    color: '#16697A',
    stopCodes: ['#00419', '#00417', '#00415', '#00418', '#00413', '#00414', '#00412'],
    corridorToB3: [
      [-6.3755, 106.854],
      [-6.3835, 106.879],
      [-6.3965, 106.912],
    ],
  },
  {
    clusterId: 'cls-depok-timur',
    clusterName: 'Klaster Depok Timur',
    shortLabel: 'Depok Timur',
    color: '#0B2B3C',
    stopCodes: ['#00421', '#00416'],
    corridorToB3: [
      [-6.3975, 106.878],
      [-6.4075, 106.911],
    ],
  },
  {
    clusterId: 'cls-jaksel',
    clusterName: 'Klaster Jakarta Selatan',
    shortLabel: 'Jakarta Selatan',
    color: '#C98A1B',
    stopCodes: ['#00420', '#00414'],
    corridorToB3: [
      [-6.352, 106.866],
      [-6.379, 106.898],
      [-6.401, 106.923],
    ],
  },
];

interface ResolvedRoute extends RouteDefinition {
  stops: DropboxPoint[];
  coords: [number, number][];
  totalKm: number;
  status: MilkRunCluster['status'];
  manifestCode?: string;
}

function createStopPin(order: number, color: string, highlighted: boolean): L.DivIcon {
  const size = highlighted ? 30 : 26;
  const ring = highlighted
    ? `box-shadow:0 0 0 3px #5FD3BC,0 4px 10px rgba(11,43,60,.3);`
    : `box-shadow:0 2px 6px rgba(11,43,60,.25);`;
  return L.divIcon({
    className: 'sisa-map-pin',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:${color};color:#fff;border:2px solid #fff;display:grid;place-items:center;font:700 11px/1 Poppins,sans-serif;${ring}"><span style="transform:rotate(45deg)">${order}</span></div>`,
  });
}

function createFacilityPin(kind: 'b3' | 'paper'): L.DivIcon {
  const bg = kind === 'b3' ? '#C2544B' : '#3D9A5B';
  const label = kind === 'b3' ? 'B3' : 'C';
  return L.divIcon({
    className: 'sisa-map-pin',
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    popupAnchor: [0, -20],
    html: `<div style="width:38px;height:38px;border-radius:12px;background:${bg};color:#fff;border:2.5px solid #fff;display:grid;place-items:center;font:700 12px/1 Poppins,sans-serif;box-shadow:0 4px 14px rgba(11,43,60,.34);">${label}</div>`,
  });
}

function buildStopPopup(point: DropboxPoint, order: number, clusterName: string): HTMLElement {
  const wrap = document.createElement('div');
  const badge = document.createElement('p');
  badge.className = 'text-[10.5px] font-semibold text-mid';
  badge.textContent = `Pemberhentian #${order} · ${clusterName}`;
  wrap.appendChild(badge);

  const title = document.createElement('p');
  title.className = 'mt-0.5 text-[13px] font-bold text-deep';
  title.textContent = `${point.name} (${point.code})`;
  wrap.appendChild(title);

  const meta = document.createElement('p');
  meta.className = 'mt-0.5 text-[11.5px] text-ink-2';
  meta.textContent = `${point.kecamatan}, ${point.city} · ${point.type === 'kampus' ? 'Titik Kampus' : 'Apotek Mitra'}`;
  wrap.appendChild(meta);
  return wrap;
}

function buildFacilityPopup(fac: DisposalFacility): HTMLElement {
  const wrap = document.createElement('div');
  const tag = document.createElement('p');
  tag.className = fac.kind === 'b3' ? 'text-[10.5px] font-bold text-compA' : 'text-[10.5px] font-bold text-ok';
  tag.textContent = fac.kind === 'b3' ? 'TUJUAN AKHIR LIMBAH B3' : 'TUJUAN DAUR ULANG KERTAS';
  wrap.appendChild(tag);

  const title = document.createElement('p');
  title.className = 'mt-0.5 text-[13px] font-bold text-deep';
  title.textContent = fac.name;
  wrap.appendChild(title);

  const addr = document.createElement('p');
  addr.className = 'mt-0.5 text-[11.5px] text-ink-2';
  addr.textContent = fac.address;
  wrap.appendChild(addr);

  const note = document.createElement('p');
  note.className = 'mt-1 text-[11px] font-medium text-deep';
  note.textContent = fac.licenseNote;
  wrap.appendChild(note);
  return wrap;
}

interface MilkRunRouteMapProps {
  clusters: MilkRunCluster[];
  selectedClusterId?: string;
  onSelectClusterId?: (clusterId: string) => void;
  onScheduleCluster?: (clusterId: string) => void;
  heightClass?: string;
}

/**
 * Peta interaktif Leaflet rute pengambilan gabungan (milk-run) dari apotek/klinik kampus
 * menuju Fasilitas Pengelola Limbah B3 Berizin (serta jalur kertas opsional Kantong C).
 */
export function MilkRunRouteMap({
  clusters,
  selectedClusterId: controlledId,
  onSelectClusterId,
  onScheduleCluster,
  heightClass = 'h-[300px] sm:h-[340px]',
}: MilkRunRouteMapProps) {
  const [internalId, setInternalId] = useState<string>('cls-depok-barat');
  const [showPaperRoute, setShowPaperRoute] = useState(false);

  const activeId = controlledId ?? internalId;
  const setActiveId = (id: string) => {
    setInternalId(id);
    onSelectClusterId?.(id);
  };

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const stopMarkersRef = useRef<Map<string, L.Marker>>(new Map());

  const routes: ResolvedRoute[] = useMemo(() => {
    return ROUTE_DEFS.map((def) => {
      const stops = def.stopCodes
        .map((code) => DROPBOX_POINTS.find((p) => p.code === code))
        .filter((p): p is DropboxPoint => Boolean(p));

      const coords: [number, number][] = [
        ...stops.map((s): [number, number] => [s.lat, s.lng]),
        ...def.corridorToB3,
        [B3_FACILITY.lat, B3_FACILITY.lng],
      ];

      let km = 0;
      for (let i = 1; i < coords.length; i++) {
        km += distanceKmBetween(
          { lat: coords[i - 1][0], lng: coords[i - 1][1] },
          { lat: coords[i][0], lng: coords[i][1] },
        );
      }

      const clusterState = clusters.find((c) => c.id === def.clusterId);
      return {
        ...def,
        stops,
        coords,
        totalKm: Math.round(km * 10) / 10,
        status: clusterState?.status ?? 'siap',
        manifestCode: clusterState?.manifestCode,
      };
    });
  }, [clusters]);

  const activeRoute = routes.find((r) => r.clusterId === activeId) ?? null;

  // Inisialisasi Leaflet map sekali saja
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, { zoomControl: false, attributionControl: true });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);
    L.control.zoom({ position: 'topleft' }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 120);

    return () => {
      window.clearTimeout(resizeTimer);
      stopMarkersRef.current.clear();
      layerGroupRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Render garis rute + pin apotek/kampus + pin fasilitas B3 (dan kertas opsional)
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    stopMarkersRef.current.clear();

    const visibleRoutes = activeId === 'all' ? routes : routes.filter((r) => r.clusterId === activeId);
    const boundsPoints: [number, number][] = [];

    // 1. Garis rute untuk klaster non-aktif (samar) saat mode satu klaster agar konteks terlihat
    if (activeId !== 'all') {
      routes
        .filter((r) => r.clusterId !== activeId)
        .forEach((r) => {
          L.polyline(r.coords, {
            color: r.color,
            weight: 2.5,
            opacity: 0.22,
            dashArray: '6 8',
          }).addTo(group);
        });
    }

    // 2. Garis rute utama (solid + highlight halus) & pin bernomor tiap apotek/kampus
    visibleRoutes.forEach((route) => {
      // Lapisan halo putih di bawah garis agar kontras di atas peta jalan
      L.polyline(route.coords, {
        color: '#FFFFFF',
        weight: 7,
        opacity: 0.85,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(group);

      L.polyline(route.coords, {
        color: route.color,
        weight: 4,
        opacity: 0.95,
        dashArray: route.status === 'terjadwal' ? undefined : '10 6',
        lineJoin: 'round',
        lineCap: 'round',
      })
        .bindTooltip(`${route.clusterName} → Pengelola B3 (${fmtNum(route.totalKm, 1)} km)`, { sticky: true })
        .addTo(group);

      route.coords.forEach((c) => boundsPoints.push(c));

      route.stops.forEach((stop, idx) => {
        const marker = L.marker([stop.lat, stop.lng], {
          icon: createStopPin(idx + 1, route.color, activeId !== 'all'),
          zIndexOffset: 100 + idx,
        }).addTo(group);

        marker.bindPopup(() => buildStopPopup(stop, idx + 1, route.clusterName), {
          closeButton: false,
          offset: [0, -2],
        });
        stopMarkersRef.current.set(`${route.clusterId}:${stop.code}`, marker);
      });
    });

    // 3. Jalur opsional Kantong C (Dus & Brosur → Mitra Daur Ulang Kertas)
    if (showPaperRoute) {
      const paperStart = visibleRoutes[0]?.stops[visibleRoutes[0].stops.length - 1] ?? DROPBOX_POINTS[0];
      const paperCoords: [number, number][] = [
        [paperStart.lat, paperStart.lng],
        [-6.379, 106.856],
        [PAPER_FACILITY.lat, PAPER_FACILITY.lng],
      ];
      L.polyline(paperCoords, {
        color: '#3D9A5B',
        weight: 3.5,
        opacity: 0.9,
        dashArray: '6 6',
      })
        .bindTooltip('Jalur Non-B3 (Kantong C) → Mitra Daur Ulang Kertas', { sticky: true })
        .addTo(group);

      const paperMarker = L.marker([PAPER_FACILITY.lat, PAPER_FACILITY.lng], {
        icon: createFacilityPin('paper'),
        zIndexOffset: 240,
      }).addTo(group);
      paperMarker.bindPopup(() => buildFacilityPopup(PAPER_FACILITY), { closeButton: false });
      boundsPoints.push([PAPER_FACILITY.lat, PAPER_FACILITY.lng]);
    }

    // 4. Pin Tujuan Akhir: Fasilitas Pengelola Limbah B3 Berizin
    const b3Marker = L.marker([B3_FACILITY.lat, B3_FACILITY.lng], {
      icon: createFacilityPin('b3'),
      zIndexOffset: 300,
    }).addTo(group);
    b3Marker.bindPopup(() => buildFacilityPopup(B3_FACILITY), { closeButton: false });
    boundsPoints.push([B3_FACILITY.lat, B3_FACILITY.lng]);

    if (boundsPoints.length > 0) {
      const bounds = L.latLngBounds(boundsPoints);
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [32, 32], maxZoom: 13 });
      }
    }
  }, [activeId, routes, showPaperRoute]);

  const handleFitBounds = () => {
    const map = mapRef.current;
    if (!map) return;
    const targetRoutes = activeId === 'all' ? routes : routes.filter((r) => r.clusterId === activeId);
    const pts: [number, number][] = targetRoutes.flatMap((r) => r.coords);
    if (showPaperRoute) pts.push([PAPER_FACILITY.lat, PAPER_FACILITY.lng]);
    const bounds = L.latLngBounds(pts);
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [32, 32], maxZoom: 13 });
  };

  const focusStop = (clusterId: string, point: DropboxPoint) => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo([point.lat, point.lng], 14, { duration: 0.45 });
    const marker = stopMarkersRef.current.get(`${clusterId}:${point.code}`);
    marker?.openPopup();
  };

  const focusFacility = (fac: DisposalFacility) => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo([fac.lat, fac.lng], 13, { duration: 0.45 });
  };

  return (
    <div className="space-y-3">
      {/* Pemilih Klaster Rute */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Pilih klaster rute jemput B3">
          <button
            type="button"
            onClick={() => setActiveId('all')}
            aria-pressed={activeId === 'all'}
            className={cx('chip', activeId === 'all' ? 'chip-on' : 'chip-off')}
          >
            Semua Rute (3)
          </button>
          {routes.map((r) => {
            const on = activeId === r.clusterId;
            return (
              <button
                key={r.clusterId}
                type="button"
                onClick={() => setActiveId(r.clusterId)}
                aria-pressed={on}
                className={cx('chip', on ? 'chip-on' : 'chip-off')}
              >
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: on ? '#5FD3BC' : r.color }}
                />
                {r.shortLabel}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowPaperRoute((v) => !v)}
          aria-pressed={showPaperRoute}
          className={cx(
            'inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold transition',
            showPaperRoute
              ? 'border-ok bg-compC-bg text-ok'
              : 'border-line bg-card text-ink-2 hover:bg-tint',
          )}
        >
          <Recycle size={14} aria-hidden="true" />
          Jalur Kertas (C)
        </button>
      </div>

      {/* Peta Leaflet Rute Milk-Run */}
      <div className={cx('relative isolate overflow-hidden rounded-card border border-line bg-tint shadow-card', heightClass)}>
        <div ref={containerRef} className="h-full w-full" aria-label="Peta rute jemput limbah B3 antar apotek" />

        <button
          type="button"
          onClick={handleFitBounds}
          className="absolute right-2.5 top-2.5 z-[500] inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-line bg-card/95 px-3 text-[11.5px] font-semibold text-deep shadow-card transition hover:bg-tint"
        >
          <Maximize2 size={13} className="text-mid" aria-hidden="true" />
          Lihat penuh
        </button>

        {/* Legenda Ringkas di Sudut Bawah */}
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 right-2.5 z-[500] flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-card/95 px-2.5 py-1 text-[11px] font-semibold text-deep shadow-card">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-mid" aria-hidden="true" />
            1..N Apotek/Kampus
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-card/95 px-2.5 py-1 text-[11px] font-semibold text-compA shadow-card">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-compA" aria-hidden="true" />
            B3 Pengelola Berizin
          </span>
          {showPaperRoute && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-card/95 px-2.5 py-1 text-[11px] font-semibold text-ok shadow-card">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-ok" aria-hidden="true" />
              C Daur Ulang Kertas
            </span>
          )}
        </div>
      </div>

      {/* Ringkasan Rute Aktif + Menu Lipat Daftar Pemberhentian */}
      {activeRoute ? (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-line bg-surface px-4 py-3">
            <div className="flex items-center gap-3">
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-input text-white"
                style={{ backgroundColor: activeRoute.color }}
              >
                <Route size={18} aria-hidden="true" />
              </span>
              <div>
                <p className="font-heading text-[14px] font-semibold text-deep">
                  {activeRoute.clusterName} → Pengelola B3 Berizin
                </p>
                <p className="text-[12px] text-ink-2">
                  {activeRoute.stops.length} titik jemput · ±{fmtNum(activeRoute.totalKm, 1)} km ·{' '}
                  <b className={activeRoute.status === 'terjadwal' ? 'text-ok' : 'text-warn'}>
                    {activeRoute.status === 'terjadwal' ? 'Terjadwal' : 'Siap dijemput'}
                  </b>
                </p>
              </div>
            </div>

            {onScheduleCluster && (
              <button
                type="button"
                onClick={() => onScheduleCluster(activeRoute.clusterId)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-btn bg-mid px-3.5 text-[12.5px] font-semibold text-white transition hover:bg-mid-dark"
              >
                <Truck size={14} aria-hidden="true" />
                {activeRoute.status === 'terjadwal' ? 'Perbarui Jadwal B3' : 'Jadwalkan Jemput B3'}
              </button>
            )}
          </div>

          <Disclosure
            title={`Urutan pemberhentian (${activeRoute.stops.length} titik → B3)`}
            subtitle="Ketuk lokasi untuk memfokuskan pin peta"
            className="shadow-none"
          >
            <ol className="space-y-1.5">
              {activeRoute.stops.map((stop, idx) => (
                <li key={stop.code}>
                  <button
                    type="button"
                    onClick={() => focusStop(activeRoute.clusterId, stop)}
                    className="flex min-h-[44px] w-full items-center gap-3 rounded-input px-2.5 py-2 text-left transition hover:bg-surface"
                  >
                    <span
                      className="grid h-6 w-6 shrink-0 place-items-center rounded-full font-heading text-[11px] font-bold text-white"
                      style={{ backgroundColor: activeRoute.color }}
                    >
                      {idx + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-deep">{stop.name}</span>
                      <span className="block text-[11.5px] text-ink-2">
                        {stop.code} · {stop.kecamatan}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => focusFacility(B3_FACILITY)}
                  className="flex min-h-[46px] w-full items-center gap-3 rounded-input bg-compA-bg/70 px-2.5 py-2 text-left transition hover:bg-compA-bg"
                >
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-compA text-white">
                    <Factory size={13} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-bold text-compA">{B3_FACILITY.shortName}</span>
                    <span className="block truncate text-[11.5px] text-ink-2">{B3_FACILITY.address}</span>
                  </span>
                </button>
              </li>
            </ol>
          </Disclosure>
        </div>
      ) : (
        <div className="rounded-card border border-line bg-surface px-4 py-3 text-[12.5px] text-ink-2">
          Menampilkan <b className="text-deep">3 klaster rute gabungan (milk-run)</b> dari 10 titik apotek &amp; kampus
          langsung ke <b className="text-compA">{B3_FACILITY.shortName}</b>. Pilih satu klaster di atas untuk melihat
          urutan pemberhentiannya.
        </div>
      )}
    </div>
  );
}
