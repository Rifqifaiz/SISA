import { LogOut, QrCode } from 'lucide-react';
import { Logo } from '../../components/Logo';
import { RoleSwitch } from '../../components/Screen';
import { useSisa } from '../../store/SisaContext';

export function WargaHeader({ subtitle }: { subtitle?: string }) {
  const { wargaAccount, scannedDropbox, wargaPointsBalance, logoutWarga, showToast } = useSisa();

  return (
    <header className="shrink-0 border-b border-line bg-card px-4 py-3">
      <div className="flex items-center gap-2.5">
        <Logo size={36} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h1 className="truncate font-heading text-[15px] font-semibold text-deep">
              {wargaAccount ? wargaAccount.name.split(' ')[0] : 'Web Warga'}
            </h1>
            {wargaAccount && (
              <span className="shrink-0 rounded-full bg-tint px-2 py-0.5 text-[11px] font-semibold text-mid">
                {wargaPointsBalance} poin
              </span>
            )}
          </div>
          <p className="truncate text-[12px] text-ink-2">
            {scannedDropbox ? (
              <span className="inline-flex items-center gap-1 font-medium text-mid">
                <QrCode size={12} aria-hidden="true" />
                {scannedDropbox.code} · {scannedDropbox.name}
              </span>
            ) : (
              subtitle ?? 'Mode Cepat · Tanpa login'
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
          title="Keluar sesi"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-card text-ink-2 transition hover:bg-tint"
        >
          <LogOut size={16} aria-hidden="true" />
        </button>
        <RoleSwitch />
      </div>
    </header>
  );
}
