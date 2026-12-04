import { useId } from 'react';
import { Check, TriangleAlert } from 'lucide-react';
import { cx } from '../lib/format';

export type Confidence = 'yakin' | 'periksa';

interface Props {
  label: string;
  value: string;
  confidence: Confidence;
  touched: boolean;
  hint?: string;
  onChange: (v: string) => void;
  inputMode?: 'text' | 'numeric';
}

/** Kolom hasil baca AI: hijau = yakin, kuning = ragu/periksa. Semua kolom bisa diedit. */
export function ConfidenceField({ label, value, confidence, touched, hint, onChange, inputMode = 'text' }: Props) {
  const id = useId();
  const state: 'yakin' | 'periksa' | 'diperiksa' =
    confidence === 'periksa' ? (touched ? 'diperiksa' : 'periksa') : 'yakin';
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-label text-ink-2">
          {label}
        </label>
        <ConfidenceTag state={state} />
      </div>
      <input
        id={id}
        value={value}
        inputMode={inputMode}
        onChange={(e) => onChange(e.target.value)}
        className={cx(
          'input',
          state === 'periksa' && 'border-warn bg-warn-bg focus:border-mid',
        )}
      />
      {state === 'periksa' && hint && (
        <p className="mt-1.5 flex items-start gap-1.5 text-small text-ink-2">
          <TriangleAlert size={14} className="mt-0.5 shrink-0 text-warn" strokeWidth={2} />
          {hint}
        </p>
      )}
    </div>
  );
}

export function ConfidenceTag({ state }: { state: 'yakin' | 'periksa' | 'diperiksa' }) {
  if (state === 'periksa') {
    return (
      <span className="inline-flex h-6 items-center gap-1 rounded-full bg-warn-bg px-2 text-label text-ink ring-1 ring-inset ring-warn">
        <TriangleAlert size={13} className="text-warn" strokeWidth={2.2} aria-hidden />
        Periksa
      </span>
    );
  }
  return (
    <span className="inline-flex h-6 items-center gap-1 rounded-full bg-tint px-2 text-label text-ink">
      {state === 'diperiksa' ? (
        <Check size={13} className="text-ok" strokeWidth={2.6} aria-hidden />
      ) : (
        <span className="h-2 w-2 rounded-full bg-ok" aria-hidden />
      )}
      {state === 'diperiksa' ? 'Diperiksa' : 'Yakin'}
    </span>
  );
}
