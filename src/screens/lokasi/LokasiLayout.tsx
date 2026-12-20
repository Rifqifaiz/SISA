import { ChevronDown, LogOut, Store } from 'lucide-react';
import { DROPBOX_POINTS } from '../../data/dropboxPoints';
import { RoleSwitch } from '../../components/Screen';
import { useSisa } from '../../store/SisaContext';

export function LokasiHeader() {
  const { activeLocationCode, setActiveLocationCode, lokasiSession, logoutLokasi, showToast } = useSisa();
  const current = DROPBOX_POINTS.find((p) => p.code === activeLocationCode) ?? DROPBOX_POINTS[0];

  return (
    <header className="shrink-0 space-y-2.5 border-b border-line bg-card px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-input bg-deep text-light">
            <Store size={17} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-heading text-[14px] font-semibold leading-tight text-deep">Aplikasi Lokasi</p>
            <p className="truncate text-[12px] text-ink-2">
              {lokasiSession ? lokasiSession.staffName : 'Petugas Tuan Rumah'}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              logoutLokasi();
              showToast('Keluar dari Aplikasi Lokasi');
            }}
            aria-label="Keluar dari Aplikasi Lokasi"
            title="Keluar sesi"
            className="grid h-10 w-10 place-items-center rounded-full border border-line bg-card text-ink-2 transition hover:bg-tint"
          >
            <LogOut size={16} aria-hidden="true" />
          </button>
          <RoleSwitch />
        </div>
      </div>

      {/* Pemilih lokasi lebar penuh */}
      <div className="relative">
        <label htmlFor="lokasi-switcher" className="sr-only">
          Pilih lokasi apotek atau klinik kampus
        </label>
        <select
          id="lokasi-switcher"
          value={current.code}
          onChange={(e) => {
            const next = DROPBOX_POINTS.find((p) => p.code === e.target.value);
            setActiveLocationCode(e.target.value);
            if (next) showToast(`Lokasi: ${next.name}`);
          }}
          className="min-h-[42px] w-full appearance-none rounded-input border border-line bg-surface px-3.5 pr-9 font-heading text-[13.5px] font-semibold text-deep outline-none focus-visible:border-mid focus-visible:ring-2 focus-visible:ring-tint-2"
        >
          {DROPBOX_POINTS.map((p) => (
            <option key={p.code} value={p.code}>
              {p.name} · Titik {p.code}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-mid"
          aria-hidden="true"
        />
      </div>
    </header>
  );
}
