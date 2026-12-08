import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SisaProvider, useSisa } from './store/SisaContext';
import { PhoneFrame } from './components/PhoneFrame';
import Splash from './screens/common/Splash';
import RolePicker from './screens/common/RolePicker';
import About from './screens/common/About';
import ComingSoon from './screens/common/ComingSoon';
import Login from './screens/apoteker/Login';
import Home from './screens/apoteker/Home';
import Cegah from './screens/apoteker/Cegah';
import Pilah from './screens/apoteker/Pilah';
import Olah from './screens/apoteker/Olah';
import History from './screens/apoteker/History';
import EntryDetail from './screens/apoteker/EntryDetail';
import Profile from './screens/apoteker/Profile';
import ApotekerPoin from './screens/apoteker/ApotekerPoin';
import Reminder from './screens/warga/Reminder';
import ReturnPoints from './screens/warga/ReturnPoints';
import Education from './screens/warga/Education';
import PoinSisa from './screens/warga/PoinSisa';
import { wargaPath } from './lib/qr';

// Dasbor memuat recharts: dipisah agar layar lain cepat terbuka.
const Dashboard = lazy(() => import('./screens/pemantau/Dashboard'));

function Loading() {
  return (
    <div className="grid flex-1 place-items-center text-small text-ink-2" role="status">
      Memuat…
    </div>
  );
}

function WargaEntry() {
  const { latestCegah } = useSisa();
  return <Navigate to={latestCegah ? wargaPath(latestCegah) : '/warga/SISA-CONTOH'} replace />;
}

function WargaPoinEntry() {
  const { latestCegah } = useSisa();
  const code = latestCegah?.code ?? 'SISA-CONTOH';
  return <Navigate to={`/warga/${code}/poin`} replace />;
}

export default function App() {
  return (
    <HashRouter>
      <SisaProvider>
        <PhoneFrame>
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/" element={<Splash />} />
              <Route path="/peran" element={<RolePicker />} />
              <Route path="/tentang" element={<About />} />
              <Route path="/segera/poin-sisa" element={<WargaPoinEntry />} />
              <Route path="/segera/:fitur" element={<ComingSoon />} />

              <Route path="/apoteker/login" element={<Login />} />
              <Route path="/apoteker" element={<Home />} />
              <Route path="/apoteker/cegah" element={<Cegah />} />
              <Route path="/apoteker/pilah" element={<Pilah />} />
              <Route path="/apoteker/olah" element={<Olah />} />
              <Route path="/apoteker/riwayat" element={<History />} />
              <Route path="/apoteker/riwayat/:id" element={<EntryDetail />} />
              <Route path="/apoteker/dasbor" element={<Dashboard variant="apoteker" />} />
              <Route path="/apoteker/profil" element={<Profile />} />
              <Route path="/apoteker/poin" element={<ApotekerPoin />} />

              <Route path="/warga" element={<WargaEntry />} />
              <Route path="/warga/:kode" element={<Reminder />} />
              <Route path="/warga/:kode/kembalikan" element={<ReturnPoints />} />
              <Route path="/warga/:kode/edukasi" element={<Education />} />
              <Route path="/warga/:kode/poin" element={<PoinSisa />} />

              <Route path="/pemantau" element={<Dashboard variant="pemantau" />} />
              <Route path="*" element={<Navigate to="/peran" replace />} />
            </Routes>
          </Suspense>
        </PhoneFrame>
      </SisaProvider>
    </HashRouter>
  );
}
