import { cx } from '../lib/format';

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="shrink-0 border-b border-line bg-card px-5 pb-3 pt-2">
      <div className="flex gap-1.5" aria-hidden>
        {steps.map((s, i) => (
          <span
            key={s}
            className={cx('h-1.5 flex-1 rounded-full transition-colors duration-200', i <= current ? 'bg-mid' : 'bg-line')}
          />
        ))}
      </div>
      <p className="mt-2 text-label text-ink-2" aria-live="polite">
        Langkah {Math.min(current + 1, steps.length)} dari {steps.length} ·{' '}
        <span className="text-deep">{steps[Math.min(current, steps.length - 1)]}</span>
      </p>
    </div>
  );
}
