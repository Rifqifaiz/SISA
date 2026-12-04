import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Info, LogOut, RotateCcw, ShieldCheck } from 'lucide-react';
import { AppHeader, Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { Sheet } from '../../components/Sheet';
import { OWN_PHARMACY } from '../../data/pharmacies';
import { useSisa } from '../../store/SisaContext';

export default function Profile() {
  const nav = useNavigate();
  const { reset, showToast, userEntries } = useSisa();
  const [confirm, setConfirm] = useState(false);

  return (
    <Screen
      nav="apoteker"
      header={<AppHeader title="Profil" />}
      overlay={
        confirm && (
          <Sheet title="Reset data demo?" onClose={() => setConfirm(false)}>
            <p className="text-body text-ink-2">
              {userEntries.length} entri yang dibuat selama demo akan dihapus. Data simulasi awal tetap ada.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <Button variant="secondary" onClick={() => setConfirm(false)}>
                Batal
              </Button>
              <Button
                onClick={() => {
                  reset();
                  setConfirm(false);
                  showToast('Data demo dikembalikan');
                }}
              >
                Reset
              </Button>
            </div>
          </Sheet>
        )
      }
    >
      <div className="space-y-4 px-5 py-5">
        <section className="card flex items-center gap-4 p-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-sisa-grad text-h2 text-white">NR</span>
          <div className="min-w-0">
            <p className="text-h2 text-deep">{OWN_PHARMACY.pharmacist}</p>
            <p className="text-small text-ink-2">Apoteker penanggung jawab</p>
          </div>
        </section>

        <section className="card divide-y divide-line">
          {[
            ['Kode apotek', OWN_PHARMACY.id],
            ['Nama', OWN_PHARMACY.name],
            ['Alamat', OWN_PHARMACY.address],
            ['Status', 'Mitra drop box SISA (simulasi)'],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 px-4 py-3 text-small">
              <span className="shrink-0 text-ink-2">{k}</span>
              <span className="text-right font-medium text-ink">{v}</span>
            </div>
          ))}
        </section>

        <section className="card flex items-center gap-3 p-4">
          <ShieldCheck size={20} className="shrink-0 text-mid" />
          <p className="text-small text-ink-2">
            Pengaturan akun, multi-pengguna, dan akses berjenjang: <b className="text-ink">usulan pengembangan</b>.
          </p>
        </section>

        <div className="card divide-y divide-line overflow-hidden">
          <Link to="/tentang" className="flex h-14 items-center gap-3 px-4 active:bg-tint">
            <Info size={20} className="text-mid" />
            <span className="flex-1 text-body text-ink">Tentang SISA</span>
            <ChevronRight size={18} className="text-ink-3" />
          </Link>
          <button type="button" onClick={() => setConfirm(true)} className="flex h-14 w-full items-center gap-3 px-4 text-left active:bg-tint">
            <RotateCcw size={20} className="text-mid" />
            <span className="flex-1 text-body text-ink">Reset data demo</span>
            <ChevronRight size={18} className="text-ink-3" />
          </button>
        </div>

        <Button variant="secondary" block icon={<LogOut size={18} />} onClick={() => nav('/peran')}>
          Keluar
        </Button>
      </div>
    </Screen>
  );
}
