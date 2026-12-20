import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SisaProvider } from './store/SisaContext';
import { AppShell } from './components/AppShell';
import Splash from './screens/common/Splash';
import RolePicker from './screens/common/RolePicker';
import About from './screens/common/About';
import WargaBuang from './screens/warga/WargaBuang';
import WargaPeta from './screens/warga/WargaPeta';
import WargaEdukasi from './screens/warga/WargaEdukasi';
import WargaPoin from './screens/warga/WargaPoin';
import LokasiKotak from './screens/lokasi/LokasiKotak';
import LokasiSegel from './screens/lokasi/LokasiSegel';
import LokasiSerah from './screens/lokasi/LokasiSerah';

// Pisahkan bundle Konsol & Portal PBF (memuat Recharts) agar layar mobile cepat terbuka
const KonsolOperator = lazy(() => import('./screens/konsol/KonsolOperator'));
const PortalPbf = lazy(() => import('./screens/pbf/PortalPbf'));

function Loading() {
  return (
    <div className="grid flex-1 place-items-center p-8 text-small text-ink-2" role="status">
      Memuat permukaan SISA…
    </div>
  );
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

              {/* 1. Web Warga & Mahasiswa */}
              <Route path="/warga" element={<WargaBuang />} />
              <Route path="/warga/peta" element={<WargaPeta />} />
              <Route path="/warga/edukasi" element={<WargaEdukasi />} />
              <Route path="/warga/poin" element={<WargaPoin />} />

              {/* 2. Aplikasi Lokasi (TTK / Apoteker Tuan Rumah) */}
              <Route path="/lokasi" element={<LokasiKotak />} />
              <Route path="/lokasi/segel" element={<LokasiSegel />} />
              <Route path="/lokasi/serah" element={<LokasiSerah />} />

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
