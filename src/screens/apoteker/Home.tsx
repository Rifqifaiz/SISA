import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Gift, Package, Pill, QrCode, Recycle, ScanLine, Trash2 } from 'lucide-react';
import { RoleSwitch, Screen, SectionTitle } from '../../components/Screen';
import { Logo } from '../../components/Logo';
import { StatCard } from '../../components/StatCard';
import { EntryRow } from '../../components/EntryRow';
import { OWN_PHARMACY } from '../../data/pharmacies';
import { fmtDateLong, fmtNum, greeting } from '../../lib/format';
import { todayStats } from '../../lib/stats';
import { useSisa } from '../../store/SisaContext';

export default function Home() {
  const nav = useNavigate();
  const { entries, vouchers } = useSisa();
  const pendingClaims = vouchers.filter((v) => !v.used).length;
  const now = new Date();
  const stats = useMemo(() => todayStats(entries, OWN_PHARMACY.id), [entries]);
  const recent = useMemo(() => entries.filter((e) => e.pharmacyId === OWN_PHARMACY.id).slice(0, 5), [entries]);
  const w = stats.weights;

  return (
    <Screen nav="apoteker">
      <section className="rounded-b-sheet bg-sisa-grad px-5 pb-6 pt-4 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Logo size={36} variant="glass" />
            <span className="text-h2 font-bold tracking-[1px]">SISA</span>
          </div>
          <RoleSwitch tone="glass" />
        </div>
        <h1 className="mt-4 text-h1">
          {greeting(now)}, {OWN_PHARMACY.pharmacistShort}
        </h1>
        <p className="text-small text-white/85">
          {OWN_PHARMACY.name}, {OWN_PHARMACY.city}
        </p>
        <span className="glass mt-3 inline-flex rounded-full px-3 py-1 text-label">{fmtDateLong(now)}</span>
      </section>

      <div className="space-y-6 px-5 pb-6 pt-5">
        <section aria-label="Aksi utama" className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => nav('/apoteker/cegah')}
              className="flex min-h-[156px] flex-col justify-between rounded-card bg-sisa-grad p-4 text-left text-white shadow-card transition duration-200 active:shadow-lift"
            >
              <span className="flex items-start justify-between">
                <span className="glass grid h-11 w-11 place-items-center rounded-full">
                  <Pill size={22} strokeWidth={2} />
                </span>
                <span className="glass rounded-full px-2 py-0.5 text-label">CEGAH</span>
              </span>
              <span>
                <span className="block text-h2 leading-[22px]">Serahkan Antibiotik</span>
                <span className="mt-1 block text-small text-white/85">Konseling + QR pasien</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => nav('/apoteker/pilah')}
              className="flex min-h-[156px] flex-col justify-between rounded-card bg-sisa-grad p-4 text-left text-white shadow-card transition duration-200 active:shadow-lift"
            >
              <span className="flex items-start justify-between">
                <span className="glass grid h-11 w-11 place-items-center rounded-full">
                  <ScanLine size={22} strokeWidth={2} />
                </span>
                <span className="glass rounded-full px-2 py-0.5 text-label">PILAH</span>
              </span>
              <span>
                <span className="block text-h2 leading-[22px]">Catat Obat Sisa</span>
                <span className="mt-1 block text-small text-white/85">Foto → AI → konfirmasi</span>
              </span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => nav('/apoteker/olah')}
            className="flex h-[60px] w-full items-center gap-3 rounded-btn border-[1.5px] border-mid bg-card px-4 text-left transition duration-200 active:bg-tint"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-tint-2 text-mid">
              <Recycle size={20} strokeWidth={2} />
            </span>
            <span className="flex-1 text-[15px] font-semibold text-mid">Setor Blister Kosong</span>
            <span className="rounded-full bg-tint px-2 py-0.5 text-label text-mid">OLAH</span>
            <ChevronRight size={20} className="text-mid" strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={() => nav('/apoteker/poin')}
            className="flex h-[56px] w-full items-center gap-3 rounded-btn border border-line bg-card px-4 text-left shadow-card transition duration-200 active:bg-tint"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-tint text-deep">
              <Gift size={19} strokeWidth={2} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] font-semibold text-deep">Poin & Verifikasi Klaim Warga</span>
              <span className="block truncate text-[11px] text-ink-2">Terbitkan QR poin & terima klaim voucher</span>
            </span>
            {pendingClaims > 0 && (
              <span className="rounded-full bg-warn-bg px-2 py-0.5 text-[11px] font-bold text-deep ring-1 ring-inset ring-warn">
                {pendingClaims} klaim
              </span>
            )}
            <ChevronRight size={19} className="shrink-0 text-ink-3" strokeWidth={2} />
          </button>
        </section>

        <section>
          <SectionTitle>Hari ini</SectionTitle>
          <div className="grid grid-cols-2 gap-3">
            <StatCard Icon={Package} label="Kemasan dicatat" value={stats.packages} />
            <StatCard Icon={QrCode} label="Antibiotik + QR" value={stats.cegah} hint="diserahkan" />
            <div className="card col-span-2 p-4">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-tint-2 text-mid">
                  <Trash2 size={18} strokeWidth={2} />
                </span>
                <span className="text-label text-ink-2">Berat drop box per jalur (kg)</span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[
                  ['B3 khusus', w.b3High],
                  ['B3 umum', w.b3General],
                  ['Daur ulang', w.recycle],
                ].map(([label, kg]) => (
                  <div key={label as string} className="rounded-input bg-surface px-2.5 py-2">
                    <p className="text-[20px] font-bold leading-7 text-deep">{fmtNum(kg as number, 2)}</p>
                    <p className="text-[11px] leading-4 text-ink-2">{label}</p>
                  </div>
                ))}
              </div>
            </div>
            <StatCard Icon={Recycle} label="Blister kosong" value={fmtNum(w.olah, 2)} unit="kg" className="col-span-2" hint="disetor ke jalur OLAH" />
          </div>
        </section>

        <section>
          <SectionTitle
            action={
              <Link to="/apoteker/riwayat" className="flex h-11 items-center text-small font-semibold text-mid">
                Lihat semua
              </Link>
            }
          >
            Entri terakhir
          </SectionTitle>
          <div className="card divide-y divide-line overflow-hidden">
            {recent.map((e) => (
              <EntryRow key={e.id} entry={e} />
            ))}
          </div>
        </section>
      </div>
    </Screen>
  );
}
