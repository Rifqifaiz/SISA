import { useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ChevronRight, Clock, Gift, MapPin, Navigation, Recycle } from 'lucide-react';
import { Screen } from '../../components/Screen';
import { RealMap, type MapReturnPoint } from '../../components/RealMap';
import { RETURN_POINTS, distanceKmBetween, isOpenNow } from '../../data/pharmacies';
import { cx, fmtNum } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';
import { WargaHeader } from './shared';

export default function ReturnPoints() {
  const { showToast, pointsBalance } = useSisa();
  const { kode = 'SISA-CONTOH' } = useParams();
  const { search } = useLocation();
  const [selectedId, setSelectedId] = useState<string | null>(RETURN_POINTS[0]?.id ?? null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const mapWrapRef = useRef<HTMLDivElement | null>(null);

  const points: MapReturnPoint[] = useMemo(() => {
    const now = new Date();
    const mapped = RETURN_POINTS.map((p) => ({
      ...p,
      computedKm: userLocation ? distanceKmBetween(userLocation, p) : p.distanceKm,
      open: isOpenNow(p, now),
    }));
    if (userLocation) {
      mapped.sort((a, b) => a.computedKm - b.computedKm);
    }
    return mapped.map((p, i) => ({ ...p, rank: i + 1 }));
  }, [userLocation]);

  const handleLocateClick = () => {
    if (!('geolocation' in navigator)) {
      showToast('Browser tidak mendukung akses lokasi');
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
        showToast('Izin lokasi belum aktif, menampilkan area Depok');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    );
  };

  const handleSelectCard = (id: string) => {
    setSelectedId(id);
    mapWrapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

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

        <div ref={mapWrapRef} className="space-y-1.5">
          <RealMap
            points={points}
            selectedId={selectedId}
            userLocation={userLocation}
            locating={locating}
            onSelect={setSelectedId}
            onLocateClick={handleLocateClick}
          />
          <p className="text-[11px] text-ink-2">
            Peta interaktif OpenStreetMap (geser, zoom, atau ketuk pin). Titik apotek masih data simulasi.
          </p>
        </div>

        <h2 className="text-h2 text-deep">Apotek mitra terdekat</h2>
        <div className="space-y-3">
          {points.map((p) => {
            const active = p.id === selectedId;
            const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
            return (
              <article
                key={p.id}
                className={cx(
                  'card p-4 transition duration-200',
                  active && 'ring-2 ring-mid',
                )}
              >
                <button
                  type="button"
                  onClick={() => handleSelectCard(p.id)}
                  className="flex w-full items-start gap-3 text-left"
                >
                  <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full text-small font-bold text-white', active || p.rank === 1 ? 'bg-deep' : 'bg-mid')}>
                    {p.rank}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-body font-semibold text-ink">{p.name}</h3>
                    <p className="flex items-center gap-1 text-small text-ink-2">
                      <MapPin size={13} /> {p.area} · {fmtNum(p.computedKm, 1)} km
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-small text-ink-2">
                      <Clock size={13} /> {p.hours}
                      <span className={cx('ml-1 rounded-full px-2 text-[11px] font-medium leading-5', p.open ? 'bg-tint-2 text-deep' : 'bg-surface text-ink-2')}>
                        {p.open ? 'Buka' : 'Tutup'}
                      </span>
                    </p>
                  </div>
                </button>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectCard(p.id)}
                    className="inline-flex h-10 flex-1 items-center justify-center rounded-button border border-line bg-surface px-3 text-small font-medium text-deep transition active:scale-[0.98]"
                  >
                    Lihat di peta
                  </button>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-button border-[1.5px] border-mid bg-card px-3 text-small font-semibold text-mid transition active:scale-[0.98]"
                  >
                    <Navigation size={15} />
                    Petunjuk arah
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        <Link
          to={`/warga/${kode}/poin${search}`}
          className="card flex items-center gap-3 border border-mid/25 bg-tint/60 p-4 active:shadow-lift"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sisa-grad text-white">
            <Gift size={19} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-small font-semibold text-deep">Klaim +15 s.d. +20 Poin SISA di Apotek</span>
            <span className="block text-[12px] text-ink-2">
              Minta QR klaim dari apoteker saat menyerahkan obat sisa · Saldo: <b>{pointsBalance} poin</b>
            </span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-mid" />
        </Link>

        <div className="flex gap-3 rounded-card bg-tint p-4">
          <Recycle size={18} className="mt-0.5 shrink-0 text-mid" />
          <p className="text-small text-ink-2">Blister kosong juga bisa disetor ke apotek atau bank sampah untuk jalur OLAH.</p>
        </div>
      </div>
    </Screen>
  );
}
