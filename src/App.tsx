import { lazy, Suspense, type ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SisaProvider, useSisa } from './store/SisaContext';
import { AppShell } from './components/AppShell';
import Splash from './screens/common/Splash';
import RolePicker from './screens/common/RolePicker';
import About from './screens/common/About';
import WargaLoginGate from './screens/warga/WargaLoginGate';
import WargaBuang from './screens/warga/WargaBuang';
import WargaPeta from './screens/warga/WargaPeta';
import WargaEdukasi from './screens/warga/WargaEdukasi';
import WargaPoin from './screens/warga/WargaPoin';
import LokasiLoginGate from './screens/lokasi/LokasiLoginGate';
import LokasiKotak from './screens/lokasi/LokasiKotak';
import LokasiSegel from './screens/lokasi/LokasiSegel';
import LokasiSerah from './screens/lokasi/LokasiSerah';

// Pisahkan bundle Deteksi Kamera (OCR), Konsol & Portal PBF (Recharts) agar layar awal ringan
const WargaDeteksi = lazy(() => import('./screens/warga/WargaDeteksi'));
const KonsolOperator = lazy(() => import('./screens/konsol/KonsolOperator'));
const PortalPbf = lazy(() => import('./screens/pbf/PortalPbf'));

function Loading() {
  return (
    <div className="grid flex-1 place-items-center p-8 text-small text-ink-2" role="status">
      Memuat permukaan SISA…
    </div>
  );
}

function WargaGuard({ children }: { children: ReactNode }) {
  const { wargaAccount, wargaGuestEntered } = useSisa();
  if (!wargaAccount && !wargaGuestEntered) return <WargaLoginGate />;
  return <>{children}</>;
}

function LokasiGuard({ children }: { children: ReactNode }) {
  const { lokasiSession } = useSisa();
  if (!lokasiSession) return <LokasiLoginGate />;
  return <>{children}</>;
}

export default function App() {
  return (
    <HashRouter>
      <SisaProvider>
        <AppShell>
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/" element={<Splash />} />
              <Route path="/peran" element={<RolePicker />} />
              <Route path="/tentang" element={<About />} />

              {/* 1. Web Warga & Mahasiswa (pintu masuk login opsional / mode cepat) */}
              <Route path="/warga" element={<WargaGuard><WargaBuang /></WargaGuard>} />
              <Route path="/warga/deteksi" element={<WargaGuard><WargaDeteksi /></WargaGuard>} />
              <Route path="/warga/peta" element={<WargaGuard><WargaPeta /></WargaGuard>} />
              <Route path="/warga/edukasi" element={<WargaGuard><WargaEdukasi /></WargaGuard>} />
              <Route path="/warga/poin" element={<WargaGuard><WargaPoin /></WargaGuard>} />

              {/* 2. Aplikasi Lokasi (login petugas TTK / apoteker tuan rumah) */}
              <Route path="/lokasi" element={<LokasiGuard><LokasiKotak /></LokasiGuard>} />
              <Route path="/lokasi/segel" element={<LokasiGuard><LokasiSegel /></LokasiGuard>} />
              <Route path="/lokasi/serah" element={<LokasiGuard><LokasiSerah /></LokasiGuard>} />

              {/* 3. Konsol Operator & Verifikator Farmasi SISA (+ akses baca Dinkes/BPOM) */}
              <Route path="/konsol" element={<KonsolOperator />} />

              {/* 4. Portal PBF (produk utama yang dibayar) */}
              <Route path="/pbf" element={<PortalPbf />} />

              <Route path="*" element={<Navigate to="/peran" replace />} />
            </Routes>
          </Suspense>
        </AppShell>
      </SisaProvider>
    </HashRouter>
  );
}
