import { useMemo, useState, type ReactNode } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, FileDown, Info, Lock, Package, Pill, QrCode, Recycle, Trash2 } from 'lucide-react';
import { AppHeader, Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { StatCard } from '../../components/StatCard';
import { OWN_PHARMACY } from '../../data/pharmacies';
import { cx, fmtNum } from '../../lib/format';
import { printDashboardPdf } from '../../lib/printReport';
import {
  antibioticGroups,
  filterEntries,
  kecamatanCounts,
  kpis,
  reasonBreakdown,
  toCsv,
  weeklySeries,
  type RegionFilter,
} from '../../lib/stats';
import { useSisa } from '../../store/SisaContext';
import { REASONS, REGIONS, type Reason } from '../../types';

/* Warna dari DESIGN.md. Urutan dipilih lewat validator agar pasangan bersebelahan tetap terbedakan. */
const REASON_COLORS: Record<Reason, string> = {
  'Sudah sembuh': '#0B2B3C',
  'Berlebih saat beli': '#5FD3BC',
  Lupa: '#16697A',
  'Diganti dokter': '#A8E8DB',
  'Efek samping': '#2E8F95',
  Lainnya: '#C9F3EA',
};
const ROUTES = [
  { key: 'b3High', label: 'B3 risiko tinggi', color: '#0B2B3C' },
  { key: 'b3General', label: 'B3 umum', color: '#16697A' },
  { key: 'recycle', label: 'Daur ulang kemasan sekunder', color: '#5FD3BC' },
  { key: 'olah', label: 'Blister → OLAH', color: '#C9F3EA' },
] as const;
const HEAT = ['#C9F3EA', '#A8E8DB', '#5FD3BC', '#16697A', '#0B2B3C'];
const AXIS_TICK = { fontSize: 11, fill: '#5B6B6E', fontFamily: 'Poppins' };

/** Tick sumbu yang rapi (0, 0,5, 1, …) agar angka tidak terpotong atau janggal. */
function niceTicks(max: number, target = 4): number[] {
  if (max <= 0) return [0, 1];
  const raw = max / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const top = Math.ceil(max / step) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => Math.round(i * step * 1000) / 1000);
}

interface TipItem {
  name?: string | number;
  value?: number | string | (number | string)[];
  color?: string;
  payload?: { fill?: string };
}

function ChartTip({ active, payload, label, unit = '' }: { active?: boolean; payload?: TipItem[]; label?: string | number; unit?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-input border border-line bg-card px-3 py-2 text-small shadow-lift">
      {label !== undefined && label !== '' && <p className="mb-1 font-semibold text-deep">{label}</p>}
      {payload.map((p) => (
        <p key={String(p.name)} className="flex items-center gap-2 text-ink">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.color ?? p.payload?.fill }} />
          <span className="text-ink-2">{p.name}</span>
          <span className="ml-auto pl-2 font-semibold">
            {typeof p.value === 'number' ? fmtNum(p.value, 2) : String(p.value)}
            {unit}
          </span>
        </p>
      ))}
    </div>
  );
}

function ChartCard({ title, caption, children }: { title: string; caption?: string; children: ReactNode }) {
  return (
    <section className="card p-4">
      <h2 className="text-h2 text-deep">{title}</h2>
      {caption && <p className="text-small text-ink-2">{caption}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

const Empty = () => <p className="py-8 text-center text-small text-ink-2">Belum ada laporan pada filter ini.</p>;

export default function Dashboard({ variant }: { variant: 'pemantau' | 'apoteker' }) {
  const { entries, userEntries, showToast } = useSisa();
  const [region, setRegion] = useState<RegionFilter>('Depok');
  const [days, setDays] = useState<30 | 90>(30);

  const filtered = useMemo(() => filterEntries(entries, region, days), [entries, region, days]);
  const k = useMemo(() => kpis(filtered), [filtered]);
  const groups = useMemo(() => antibioticGroups(filtered), [filtered]);
  const reasons = useMemo(() => {
    const list = reasonBreakdown(filtered);
    return REASONS.map((r) => list.find((x) => x.reason === r) ?? { reason: r, count: 0 });
  }, [filtered]);
  const weekCount = days === 30 ? 4 : 13;
  const weeks = useMemo(
    () => weeklySeries(filterEntries(entries, region, weekCount * 7), weekCount),
    [entries, region, weekCount],
  );
  const kec = useMemo(() => kecamatanCounts(filtered, region), [filtered, region]);
  const newCount = useMemo(() => filterEntries(userEntries, region, days).length, [userEntries, region, days]);

  const reasonTotal = reasons.reduce((s, r) => s + r.count, 0);
  const kgTicks = niceTicks(Math.max(0, ...weeks.map((w) => w.b3High + w.b3General + w.recycle + w.olah)));
  const pkgTicks = niceTicks(Math.max(0, ...weeks.map((w) => w.packages)));
  const maxKec = Math.max(1, ...kec.map((c) => c.count));
  const level = (n: number) => (n === 0 ? -1 : Math.min(4, Math.ceil((n / maxKec) * 5) - 1));

  const downloadCsv = () => {
    const blob = new Blob(['﻿' + toCsv(filtered)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sisa-sinyal-dini-${region.toLowerCase().replace(/\s+/g, '-')}-${days}hari.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`CSV diunduh · ${filtered.length} baris`);
  };

  const chip = (on: boolean) => cx('chip', on ? 'chip-on' : 'chip-off');
  const access = variant === 'pemantau' ? 'Dinkes Kota Depok · Baca saja' : `${OWN_PHARMACY.name} · Baca saja`;

  return (
    <Screen
      nav={variant === 'apoteker' ? 'apoteker' : undefined}
      header={
        <AppHeader
          title="Dasbor Sinyal Dini"
          subtitle="Sinyal dini, bukan prevalensi · Data simulasi"
          back={variant === 'pemantau' ? '/peran' : undefined}
        />
      }
    >
      <div className="space-y-3 border-b border-line bg-card px-5 pb-4 pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-deep px-3 text-label text-white">
            <Lock size={13} /> {access}
          </span>
          {newCount > 0 && (
            <span className="inline-flex h-7 items-center rounded-full bg-tint-2 px-3 text-label text-deep">+{newCount} entri dari demo</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter wilayah">
          {(['Semua', ...REGIONS] as RegionFilter[]).map((r) => (
            <button key={r} type="button" aria-pressed={region === r} onClick={() => setRegion(r)} className={chip(region === r)}>
              {r === 'Semua' ? 'Semua wilayah' : r}
            </button>
          ))}
        </div>
        <div role="radiogroup" aria-label="Rentang waktu" className="grid grid-cols-2 gap-1 rounded-btn bg-tint p-1">
          {([30, 90] as const).map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={days === d}
              onClick={() => setDays(d)}
              className={cx('h-10 rounded-input text-[14px] font-semibold transition duration-200', days === d ? 'bg-card text-mid shadow-card' : 'text-ink-2')}
            >
              {d} hari terakhir
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4 px-5 pb-6 pt-4">
        <div className="flex gap-2 rounded-card bg-tint p-3 text-small text-ink-2">
          <Info size={16} className="mt-0.5 shrink-0 text-mid" />
          <span>
            Angka di sini adalah <b className="text-ink">jumlah laporan</b> dari apotek mitra, dipakai sebagai sinyal dini untuk
            menindaklanjuti, bukan gambaran kondisi wilayah.
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <StatCard Icon={Package} label="Kemasan dipilah" value={fmtNum(k.packages, 0)} />
          <StatCard
            Icon={Pill}
            label="Antibiotik dikembalikan"
            value={fmtNum(k.antibiotics, 0)}
            hint={k.packages ? `${Math.round((k.antibiotics / k.packages) * 100)}% dari kemasan` : undefined}
          />
          <StatCard Icon={QrCode} label="QR CEGAH diterbitkan" value={fmtNum(k.qr, 0)} />
          <StatCard Icon={Recycle} label="Blister kosong" value={fmtNum(k.blisterKg, 1)} unit="kg" />
          <div className="card col-span-2 p-4">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-tint-2 text-mid">
                <Trash2 size={18} />
              </span>
              <span className="text-label text-ink-2">Berat per jalur (kg)</span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[
                ['B3 tinggi', k.weights.b3High],
                ['B3 umum', k.weights.b3General],
                ['Daur ulang', k.weights.recycle],
              ].map(([l, v]) => (
                <div key={l as string} className="rounded-input bg-surface px-2.5 py-2">
                  <p className="text-[20px] font-bold leading-7 text-deep">{fmtNum(v as number, 2)}</p>
                  <p className="text-[11px] leading-4 text-ink-2">{l}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <ChartCard title="Golongan antibiotik paling sering tersisa" caption="Jumlah kemasan antibiotik yang dikembalikan">
          {groups.length === 0 ? (
            <Empty />
          ) : (
            <ResponsiveContainer width="100%" height={groups.length * 38 + 8}>
              <BarChart data={groups} layout="vertical" margin={{ top: 0, right: 36, bottom: 0, left: 0 }}>
                <XAxis type="number" hide allowDecimals={false} />
                <YAxis type="category" dataKey="group" width={104} tick={AXIS_TICK} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: '#E8F5F3' }} content={<ChartTip unit=" kemasan" />} />
                <Bar dataKey="count" name="Kemasan" fill="#16697A" barSize={18} radius={[0, 4, 4, 0]} isAnimationActive={false}>
                  <LabelList dataKey="count" position="right" style={{ fontSize: 12, fontWeight: 600, fill: '#191C1D', fontFamily: 'Poppins' }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Alasan tidak dihabiskan" caption="Jawaban warga saat mengembalikan obat">
          {reasonTotal === 0 ? (
            <Empty />
          ) : (
            <>
              <div className="relative mx-auto h-[176px] w-[176px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={reasons.filter((r) => r.count > 0)}
                      dataKey="count"
                      nameKey="reason"
                      innerRadius={54}
                      outerRadius={84}
                      startAngle={90}
                      endAngle={-270}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                      isAnimationActive={false}
                    >
                      {reasons
                        .filter((r) => r.count > 0)
                        .map((r) => (
                          <Cell key={r.reason} fill={REASON_COLORS[r.reason]} />
                        ))}
                    </Pie>
                    <Tooltip content={<ChartTip unit=" laporan" />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                  <div>
                    <p className="text-[22px] font-bold leading-7 text-deep">{reasonTotal}</p>
                    <p className="text-[11px] leading-4 text-ink-2">laporan</p>
                  </div>
                </div>
              </div>
              <ul className="mt-3 space-y-1.5">
                {reasons.map((r) => (
                  <li key={r.reason} className="flex items-center gap-2 text-small">
                    <span className="h-3 w-3 shrink-0 rounded-sm ring-1 ring-inset ring-line" style={{ background: REASON_COLORS[r.reason] }} />
                    <span className="flex-1 text-ink">{r.reason}</span>
                    <span className="w-16 shrink-0 text-right text-ink-2">{r.count} lap.</span>
                    <span className="w-10 shrink-0 text-right font-semibold text-ink">{Math.round((r.count / reasonTotal) * 100)}%</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </ChartCard>

        <ChartCard title="Tren kemasan per minggu" caption={`Kemasan dipilah, ${weekCount} minggu penuh terakhir (label = awal minggu)`}>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={weeks} margin={{ top: 16, right: 12, bottom: 0, left: -8 }}>
              <CartesianGrid vertical={false} stroke="#E8F5F3" />
              <XAxis dataKey="label" tick={AXIS_TICK} axisLine={{ stroke: '#CFE3E6' }} tickLine={false} interval={weekCount > 6 ? 2 : 0} padding={{ left: 10, right: 18 }} />
              <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={32} ticks={pkgTicks} domain={[0, pkgTicks[pkgTicks.length - 1]]} />
              <Tooltip cursor={{ stroke: '#CFE3E6' }} content={<ChartTip unit=" kemasan" />} />
              <Line
                type="monotone"
                dataKey="packages"
                name="Kemasan"
                stroke="#16697A"
                strokeWidth={2}
                dot={{ r: 4, fill: '#16697A', stroke: '#FFFFFF', strokeWidth: 2 }}
                activeDot={{ r: 6, fill: '#16697A', stroke: '#FFFFFF', strokeWidth: 2 }}
                isAnimationActive={false}
              >
                <LabelList
                  dataKey="packages"
                  position="top"
                  content={(props) => {
                    const { x, y, index, value } = props as { x?: number; y?: number; index?: number; value?: number };
                    if (index !== weeks.length - 1 || x === undefined || y === undefined) return null;
                    return (
                      <text x={x} y={y - 10} textAnchor="end" fontSize={12} fontWeight={600} fill="#191C1D" fontFamily="Poppins">
                        {value}
                      </text>
                    );
                  }}
                />
              </Line>
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Berat per jalur" caption={`kg per minggu, ${weekCount} minggu terakhir, ditumpuk per jalur`}>
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={weeks} margin={{ top: 4, right: 14, bottom: 0, left: -8 }}>
              <CartesianGrid vertical={false} stroke="#E8F5F3" />
              <XAxis dataKey="label" tick={AXIS_TICK} axisLine={{ stroke: '#CFE3E6' }} tickLine={false} interval={weekCount > 6 ? 2 : 0} />
              <YAxis
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
                width={36}
                ticks={kgTicks}
                domain={[0, kgTicks[kgTicks.length - 1]]}
                tickFormatter={(v: number) => fmtNum(v, 2)}
              />
              <Tooltip cursor={{ fill: '#E8F5F3' }} content={<ChartTip unit=" kg" />} />
              {ROUTES.map((r, i) => (
                <Bar
                  key={r.key}
                  dataKey={r.key}
                  name={r.label}
                  stackId="w"
                  fill={r.color}
                  stroke="#FFFFFF"
                  strokeWidth={1}
                  maxBarSize={20}
                  radius={i === ROUTES.length - 1 ? [4, 4, 0, 0] : 0}
                  isAnimationActive={false}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
          <ul className="mt-3 space-y-1.5">
            {ROUTES.map((r) => (
              <li key={r.key} className="flex items-center gap-2 text-small">
                <span className="h-3 w-3 shrink-0 rounded-sm ring-1 ring-inset ring-line" style={{ background: r.color }} />
                <span className="flex-1 text-ink">{r.label}</span>
                <span className="font-semibold text-ink">{fmtNum(k.weights[r.key], 2)} kg</span>
              </li>
            ))}
          </ul>
        </ChartCard>

        <ChartCard title="Jumlah laporan per kecamatan" caption={region === 'Semua' ? '12 kecamatan dengan laporan terbanyak' : `Kecamatan di ${region}`}>
          <div className="grid grid-cols-3 gap-2">
            {kec.map((c) => {
              const lv = level(c.count);
              const bg = lv < 0 ? '#F7FAFB' : HEAT[lv];
              const dark = lv >= 3;
              return (
                <div
                  key={`${c.region}-${c.kecamatan}`}
                  className={cx('flex min-h-[64px] flex-col justify-between rounded-input p-2', lv < 0 && 'border border-line')}
                  style={{ background: bg }}
                  title={`${c.kecamatan}: ${c.count} laporan`}
                >
                  <span className={cx('text-[11px] font-medium leading-[14px]', dark ? 'text-white' : 'text-deep')}>{c.kecamatan}</span>
                  <span className={cx('text-[17px] font-bold leading-6', dark ? 'text-white' : 'text-deep')}>
                    {c.count}
                    {region === 'Semua' && (
                      <span className={cx('ml-1 text-[10px] font-medium', dark ? 'text-white/80' : 'text-ink-2')}>
                        {c.region.replace('Jakarta ', 'J')}
                      </span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex items-center gap-2 text-[11px] text-ink-2">
            <span>Jumlah laporan: sedikit</span>
            <span className="flex flex-1 gap-0.5">
              {HEAT.map((h) => (
                <span key={h} className="h-2.5 flex-1 rounded-sm" style={{ background: h }} />
              ))}
            </span>
            <span>banyak</span>
          </div>
        </ChartCard>

        <div className="grid grid-cols-2 gap-3">
          <Button variant="primary" icon={<Download size={18} />} onClick={downloadCsv} className="px-3">
            Unduh CSV
          </Button>
          <Button
            variant="secondary"
            icon={<FileDown size={18} />}
            onClick={() =>
              printDashboardPdf({
                regionLabel: region === 'Semua' ? 'Semua Wilayah' : region,
                days,
                kpis: k,
                groups,
                reasons,
                kecamatan: kec,
              })
            }
            className="px-3"
          >
            Unduh PDF
          </Button>
        </div>
        <p className="text-center text-small text-ink-2">Sinyal dini, bukan prevalensi · Data simulasi</p>
      </div>
    </Screen>
  );
}
