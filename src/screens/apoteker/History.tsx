import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { AppHeader, Screen } from '../../components/Screen';
import { EntryRow, entryRisk } from '../../components/EntryRow';
import { Button } from '../../components/Button';
import { OWN_PHARMACY } from '../../data/pharmacies';
import { productById } from '../../data/products';
import { cx, dayLabel } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';
import type { Entry, Pillar, Risk } from '../../types';

const PILLARS: (Pillar | 'Semua')[] = ['Semua', 'CEGAH', 'PILAH', 'OLAH'];
const RISKS: (Risk | 'Semua')[] = ['Semua', 'Tinggi', 'Sedang', 'Rendah'];
const PAGE = 40;

function matchesQuery(e: Entry, q: string): boolean {
  if (!q) return true;
  if (e.pillar === 'PILAH') {
    const hay = [e.name, e.active, e.batch, e.atc, e.qrCode, e.reason, e.packagingType].filter(Boolean).join(' ').toLowerCase();
    return hay.includes(q);
  }
  if (e.pillar === 'CEGAH') {
    const p = productById(e.productId);
    const hay = [e.code, p?.name, p?.active, p?.atc].filter(Boolean).join(' ').toLowerCase();
    return hay.includes(q);
  }
  return `blister kosong ${e.source}`.toLowerCase().includes(q);
}

export default function History() {
  const { entries } = useSisa();
  const [pillar, setPillar] = useState<Pillar | 'Semua'>('Semua');
  const [risk, setRisk] = useState<Risk | 'Semua'>('Semua');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter(
      (e) =>
        e.pharmacyId === OWN_PHARMACY.id &&
        (pillar === 'Semua' || e.pillar === pillar) &&
        (risk === 'Semua' || entryRisk(e) === risk) &&
        matchesQuery(e, q),
    );
  }, [entries, pillar, risk, query]);

  const groups = useMemo(() => {
    const out: { label: string; items: Entry[] }[] = [];
    for (const e of filtered.slice(0, limit)) {
      const label = dayLabel(e.date);
      const last = out[out.length - 1];
      if (last && last.label === label) last.items.push(e);
      else out.push({ label, items: [e] });
    }
    return out;
  }, [filtered, limit]);

  const chip = (active: boolean) => cx('chip', active ? 'chip-on' : 'chip-off');

  return (
    <Screen
      nav="apoteker"
      header={<AppHeader title="Riwayat" subtitle={`${filtered.length} entri · ${OWN_PHARMACY.name}`} />}
    >
      <div className="space-y-2.5 border-b border-line bg-card px-5 pb-3 pt-3">
        <div className="relative">
          <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE);
            }}
            placeholder="Cari obat, kode QR SISA, bets, alasan…"
            aria-label="Cari riwayat entri"
            className="input h-10 pl-9 pr-9 text-small"
          />
          {query && (
            <button
              type="button"
              aria-label="Hapus pencarian"
              onClick={() => setQuery('')}
              className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-ink-2 active:bg-tint"
            >
              <X size={15} />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter pilar">
          {PILLARS.map((p) => (
            <button key={p} type="button" aria-pressed={pillar === p} className={chip(pillar === p)} onClick={() => { setPillar(p); setLimit(PAGE); }}>
              {p === 'Semua' ? 'Semua pilar' : p}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter risiko">
          {RISKS.map((r) => (
            <button key={r} type="button" aria-pressed={risk === r} className={chip(risk === r)} onClick={() => { setRisk(r); setLimit(PAGE); }}>
              {r === 'Semua' ? 'Semua risiko' : r}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-5 px-5 pb-6 pt-4">
        {groups.map((g) => (
          <section key={g.label}>
            <h2 className="mb-2 text-label text-ink-2">{g.label.toUpperCase()}</h2>
            <div className="card divide-y divide-line overflow-hidden">
              {g.items.map((e) => (
                <EntryRow key={e.id} entry={e} />
              ))}
            </div>
          </section>
        ))}
        {filtered.length === 0 && (
          <p className="pt-10 text-center text-small text-ink-2">Belum ada entri untuk filter ini.</p>
        )}
        {filtered.length > limit && (
          <Button variant="secondary" block onClick={() => setLimit((l) => l + PAGE)}>
            Muat lebih banyak
          </Button>
        )}
      </div>
    </Screen>
  );
}
