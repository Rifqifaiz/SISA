import { LogOut, QrCode, UserCheck } from 'lucide-react';
import { Logo } from '../../components/Logo';
import { RoleSwitch } from '../../components/Screen';
import { useSisa } from '../../store/SisaContext';

export function WargaHeader({ subtitle }: { subtitle?: string }) {
  const { wargaAccount, scannedDropbox, wargaPointsBalance, logoutWarga, showToast } = useSisa();

  return (
    <header className="shrink-0 border-b border-line bg-card px-3.5 py-2.5">
      <div className="flex items-center gap-2">
        <Logo size={36} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h1 className="truncate font-heading text-[15px] font-semibold text-deep">
              {wargaAccount ? `Halo, ${wargaAccount.name.split(' ')[0]}` : 'Web Warga (Mode Cepat)'}
            </h1>
            {wargaAccount && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-tint px-2 py-0.5 text-[11px] font-semibold text-mid">
                <UserCheck size={11} aria-hidden="true" />
                {wargaPointsBalance} poin
              </span>
            )}
          </div>
          <p className="truncate text-[11px] text-ink-2">
            {scannedDropbox ? (
              <span className="inline-flex items-center gap-1 font-medium text-mid">
                <QrCode size={11} aria-hidden="true" />
                Titik {scannedDropbox.code} · {scannedDropbox.name}
              </span>
            ) : (
              subtitle ?? 'Tanpa instal · Login opsional untuk Poin SISA'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            logoutWarga();
            showToast('Keluar dari sesi Web Warga');
          }}
          aria-label="Keluar dari Web Warga"
          title="Keluar sesi Web Warga"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-card text-ink-2 transition hover:bg-tint"
        >
          <LogOut size={17} aria-hidden="true" />
        </button>
        <RoleSwitch />
      </div>
    </header>
  );
}
