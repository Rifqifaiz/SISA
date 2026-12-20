import type { DropboxPoint } from '../types';

/**
 * 10 titik pilot Paket Cabang Depok & perbatasan Jakarta Selatan (7 apotek + 3 titik kampus co-branding PBF).
 * Seluruh nama apotek dan pengelola bersifat fiktif untuk simulasi prototipe.
 */
export const DROPBOX_POINTS: DropboxPoint[] = [
  {
    code: '#00412',
    name: 'Apotek Sehat Depok',
    type: 'apotek',
    kecamatan: 'Beji',
    city: 'Depok',
    cluster: 'Klaster Depok Barat',
    hours: '07.00–22.00',
    openHour: 7,
    closeHour: 22,
    distanceKm: 0.4,
    lat: -6.3728,
    lng: 106.8322,
    kitType: 'Retrofit',
  },
  {
    code: '#00413',
    name: 'Klinik Kampus UI',
    type: 'kampus',
    kecamatan: 'Beji',
    city: 'Depok',
    cluster: 'Klaster Depok Barat',
    hours: '08.00–17.00',
    openHour: 8,
    closeHour: 17,
    distanceKm: 0.6,
    lat: -6.3642,
    lng: 106.8271,
    kitType: 'Dropbox Baru',
  },
  {
    code: '#00414',
    name: 'Apotek Margonda Asri',
    type: 'apotek',
    kecamatan: 'Beji',
    city: 'Depok',
    cluster: 'Klaster Depok Barat',
    hours: '07.00–21.00',
    openHour: 7,
    closeHour: 21,
    distanceKm: 1.1,
    lat: -6.3684,
    lng: 106.8339,
    kitType: 'Retrofit',
  },
  {
    code: '#00415',
    name: 'Apotek Beji Medika',
    type: 'apotek',
    kecamatan: 'Beji',
    city: 'Depok',
    cluster: 'Klaster Depok Barat',
    hours: '08.00–21.00',
    openHour: 8,
    closeHour: 21,
    distanceKm: 1.5,
    lat: -6.3785,
    lng: 106.8188,
    kitType: 'Retrofit',
  },
  {
    code: '#00416',
    name: 'Apotek Sukmajaya Prima',
    type: 'apotek',
    kecamatan: 'Sukmajaya',
    city: 'Depok',
    cluster: 'Klaster Depok Timur',
    hours: '24 jam',
    openHour: 0,
    closeHour: 24,
    distanceKm: 3.1,
    lat: -6.3945,
    lng: 106.8475,
    kitType: 'Retrofit',
  },
  {
    code: '#00417',
    name: 'Apotek Pancoran Mas Farma',
    type: 'apotek',
    kecamatan: 'Pancoran Mas',
    city: 'Depok',
    cluster: 'Klaster Depok Barat',
    hours: '08.00–20.00',
    openHour: 8,
    closeHour: 20,
    distanceKm: 3.8,
    lat: -6.3982,
    lng: 106.8095,
    kitType: 'Retrofit',
  },
  {
    code: '#00418',
    name: 'Apotek Pendidikan Farmasi UI',
    type: 'kampus',
    kecamatan: 'Beji',
    city: 'Depok',
    cluster: 'Klaster Depok Barat',
    hours: '08.00–16.30',
    openHour: 8,
    closeHour: 16.5,
    distanceKm: 0.8,
    lat: -6.3688,
    lng: 106.8266,
    kitType: 'Dropbox Baru',
  },
  {
    code: '#00419',
    name: 'Apotek Cinere Sehat',
    type: 'apotek',
    kecamatan: 'Cinere',
    city: 'Depok',
    cluster: 'Klaster Depok Barat',
    hours: '07.30–21.30',
    openHour: 7.5,
    closeHour: 21.5,
    distanceKm: 5.2,
    lat: -6.3422,
    lng: 106.7845,
    kitType: 'Retrofit',
  },
  {
    code: '#00420',
    name: 'Apotek Lenteng Agung Medika',
    type: 'apotek',
    kecamatan: 'Jagakarsa',
    city: 'Jakarta Selatan',
    cluster: 'Klaster Jakarta Selatan',
    hours: '07.00–21.00',
    openHour: 7,
    closeHour: 21,
    distanceKm: 4.6,
    lat: -6.3318,
    lng: 106.8342,
    kitType: 'Retrofit',
  },
  {
    code: '#00421',
    name: 'Kantin & Koperasi Kampus UI',
    type: 'kampus',
    kecamatan: 'Beji',
    city: 'Depok',
    cluster: 'Klaster Depok Timur',
    hours: '07.30–18.00',
    openHour: 7.5,
    closeHour: 18,
    distanceKm: 0.7,
    lat: -6.3617,
    lng: 106.8295,
    kitType: 'Dropbox Baru',
  },
];

/** Hitung jarak Haversine (km) antara dua koordinat GPS. */
export function distanceKmBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

export function isPointOpenNow(p: DropboxPoint, now = new Date()): boolean {
  const h = now.getHours() + now.getMinutes() / 60;
  return h >= p.openHour && h < p.closeHour;
}
