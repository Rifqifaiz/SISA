import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cx } from '../lib/format';

interface Props {
  Icon: LucideIcon;
  label: string;
  value: ReactNode;
  unit?: string;
  hint?: ReactNode;
  className?: string;
}

export function StatCard({ Icon, label, value, unit, hint, className }: Props) {
  return (
    <div className={cx('card p-4', className)}>
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-tint-2 text-mid">
          <Icon size={18} strokeWidth={2} />
        </span>
        <span className="text-label text-ink-2">{label}</span>
      </div>
      <div className="mt-2 flex items-baseline gap-1">
        <span className="text-kpi text-deep">{value}</span>
        {unit && <span className="text-small font-medium text-ink-2">{unit}</span>}
      </div>
      {hint && <div className="mt-0.5 text-small text-ink-2">{hint}</div>}
    </div>
  );
}
