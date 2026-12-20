import { QrCode, UserCheck } from 'lucide-react';
import { Logo } from '../../components/Logo';
import { RoleSwitch } from '../../components/Screen';
import { useSisa } from '../../store/SisaContext';

export function WargaHeader({ subtitle }: { subtitle?: string }) {
  const { wargaAccount, scannedDropbox, wargaPointsBalance } = useSisa();

  return (
    <header className="shrink-0 border-b border-line bg-card px-4 py-2.5">
      <div className="flex items-center gap-2.5">
        <Logo size={36} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h1 className="truncate font-heading text-[16px] font-semibold text-deep">
              {wargaAccount ? `Halo, ${wargaAccount.name.split(' ')[0]}` : 'Web Warga SISA'}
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
        <RoleSwitch />
      </div>
    </header>
  );
}
