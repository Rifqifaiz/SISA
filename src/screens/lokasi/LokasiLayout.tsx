import { ChevronDown, Info, LogOut, Store } from 'lucide-react';
import { DROPBOX_POINTS } from '../../data/dropboxPoints';
import { RoleSwitch } from '../../components/Screen';
import { useSisa } from '../../store/SisaContext';

export function LokasiHeader() {
  const { activeLocationCode, setActiveLocationCode, lokasiSession, logoutLokasi, showToast } = useSisa();
  const current = DROPBOX_POINTS.find((p) => p.code === activeLocationCode) ?? DROPBOX_POINTS[0];

  return (
    <header className="shrink-0 border-b border-line bg-card px-3.5 py-2.5">
      <div className="flex items-center gap-2">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-input bg-deep text-light">
          <Store size={20} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[10px] font-semibold uppercase tracking-[0.5px] text-mid">
            {lokasiSession ? lokasiSession.staffName : 'Aplikasi Lokasi · Tuan Rumah'}
          </p>
          <div className="relative mt-0.5">
            <label htmlFor="lokasi-switcher" className="sr-only">
              Pilih lokasi apotek atau klinik kampus
            </label>
            <select
              id="lokasi-switcher"
              value={current.code}
              onChange={(e) => {
                const next = DROPBOX_POINTS.find((p) => p.code === e.target.value);
                setActiveLocationCode(e.target.value);
                if (next) showToast(`Lokasi aktif: ${next.name} (${next.code})`);
              }}
              className="w-full appearance-none truncate rounded-md bg-transparent pr-6 font-heading text-[14px] font-semibold text-deep outline-none focus-visible:ring-2 focus-visible:ring-mid"
            >
              {DROPBOX_POINTS.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name} · Titik {p.code}
                </option>
              ))}
            </select>
            <ChevronDown
              size={15}
              className="pointer-events-none absolute right-0.5 top-1/2 -translate-y-1/2 text-ink-2"
              aria-hidden="true"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            logoutLokasi();
            showToast('Keluar dari sesi Aplikasi Lokasi');
          }}
          aria-label="Keluar dari Aplikasi Lokasi"
          title="Keluar sesi petugas lokasi"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-card text-ink-2 transition hover:bg-tint"
        >
          <LogOut size={17} aria-hidden="true" />
        </button>
        <RoleSwitch />
      </div>

      {/* Teks penegas beban kerja lokasi */}
      <div className="mt-2 flex items-start gap-2 rounded-input bg-tint/75 px-2.5 py-2 text-[11px] leading-[15px] text-deep">
        <Info size={14} className="mt-0.5 shrink-0 text-mid" aria-hidden="true" />
        <span>
          <b>Nol beban edukasi manual</b> — tidak ada pencatatan obat satu per satu di meja apotek. Petugas cukup segel
          &amp; timbang kantong (&lt; 1 menit).
        </span>
      </div>
    </header>
  );
}
