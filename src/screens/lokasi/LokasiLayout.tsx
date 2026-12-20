import { ChevronDown, Info, LogOut, Store } from 'lucide-react';
import { DROPBOX_POINTS } from '../../data/dropboxPoints';
import { RoleSwitch } from '../../components/Screen';
import { useSisa } from '../../store/SisaContext';

export function LokasiHeader() {
  const { activeLocationCode, setActiveLocationCode, lokasiSession, logoutLokasi, showToast } = useSisa();
  const current = DROPBOX_POINTS.find((p) => p.code === activeLocationCode) ?? DROPBOX_POINTS[0];

  return (
    <header className="shrink-0 space-y-2 border-b border-line bg-card px-3.5 py-2.5">
      {/* Baris atas: identitas petugas & tombol keluar/peran */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-input bg-deep text-light">
            <Store size={16} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.5px] text-mid">Aplikasi Lokasi</p>
            <p className="truncate text-[12px] font-medium text-ink-2">
              {lokasiSession ? lokasiSession.staffName : 'Petugas Tuan Rumah'}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              logoutLokasi();
              showToast('Keluar dari sesi Aplikasi Lokasi');
            }}
            aria-label="Keluar dari Aplikasi Lokasi"
            className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-line bg-surface px-2.5 text-[11px] font-semibold text-ink-2 transition hover:bg-tint"
          >
            <LogOut size={13} aria-hidden="true" />
            Keluar
          </button>
          <RoleSwitch />
        </div>
      </div>

      {/* Baris lokasi lebar penuh agar nama apotek & kode titik terbaca utuh */}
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
            if (next) showToast(`Lokasi aktif: ${next.name} (${next.code})`);
          }}
          className="min-h-[42px] w-full appearance-none rounded-input border border-line bg-surface px-3 pr-9 font-heading text-[14px] font-semibold text-deep outline-none focus-visible:border-mid focus-visible:ring-2 focus-visible:ring-tint-2"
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

      {/* Teks penegas singkat dan jelas */}
      <div className="flex items-start gap-2 rounded-input bg-tint/70 px-2.5 py-2 text-[11px] leading-[15px] text-deep">
        <Info size={14} className="mt-0.5 shrink-0 text-mid" aria-hidden="true" />
        <span>
          <b>Nol beban edukasi manual</b> — tanpa pencatatan obat satu per satu di meja apotek. Cukup segel &amp;
          timbang (&lt; 1 menit).
        </span>
      </div>
    </header>
  );
}
