import { Link } from 'react-router-dom';
import { ChevronRight, Pill, Recycle, ScanLine } from 'lucide-react';
import { productById } from '../data/products';
import { classifyAtc } from '../data/rules';
import { fmtKg, fmtTime } from '../lib/format';
import type { Entry, Risk } from '../types';
import { RiskBadge } from './RiskBadge';

export function entryRisk(e: Entry): Risk | null {
  if (e.pillar === 'PILAH') return e.risk;
  if (e.pillar === 'CEGAH') {
    const p = productById(e.productId);
    return p ? classifyAtc(p.atc).risk : null;
  }
  return null;
}

export function entryTitle(e: Entry): string {
  if (e.pillar === 'PILAH') return e.name;
  if (e.pillar === 'CEGAH') return productById(e.productId)?.name ?? 'Antibiotik';
  return `Blister kosong ${fmtKg(e.weightKg)}`;
}

export function entrySubtitle(e: Entry): string {
  if (e.pillar === 'PILAH') {
    const of = e.qtyReceived ? `/${e.qtyReceived}` : '';
    return `Sisa ${e.qtyLeft}${of} · ${e.reason}`;
  }
  if (e.pillar === 'CEGAH') return `${e.qtyGiven} diserahkan · ${e.code}`;
  return e.source;
}

const ICONS = { CEGAH: Pill, PILAH: ScanLine, OLAH: Recycle };

export function EntryRow({ entry }: { entry: Entry }) {
  const Icon = ICONS[entry.pillar];
  const risk = entryRisk(entry);
  return (
    <Link
      to={`/apoteker/riwayat/${entry.id}`}
      className="flex items-center gap-3 px-4 py-3 transition duration-200 active:bg-tint"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-tint-2 text-mid">
        <Icon size={20} strokeWidth={2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-body font-medium text-ink">{entryTitle(entry)}</span>
          {entry.isUser && (
            <span className="shrink-0 rounded-full bg-tint px-1.5 text-[11px] font-medium leading-4 text-mid">Baru</span>
          )}
          <span className="ml-auto shrink-0">{risk && <RiskBadge risk={risk} prefix={false} />}</span>
        </span>
        <span className="mt-0.5 block truncate text-small text-ink-2">
          {entry.pillar} · {fmtTime(entry.date)} · {entrySubtitle(entry)}
        </span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-ink-3" strokeWidth={2} />
    </Link>
  );
}
