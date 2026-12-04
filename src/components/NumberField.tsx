import { useId } from 'react';
import { Minus, Plus } from 'lucide-react';

interface Props {
  label: string;
  value: string;
  onChange: (v: string) => void;
  unit?: string;
  min?: number;
  max?: number;
  placeholder?: string;
  help?: string;
}

/** Input angka besar dengan tombol − / + (area sentuh ≥ 44 px). */
export function NumberField({ label, value, onChange, unit, min = 0, max = 999, placeholder = '0', help }: Props) {
  const id = useId();
  const n = Number(value);
  const step = (d: number) => {
    const base = Number.isFinite(n) && value !== '' ? n : 0;
    onChange(String(Math.min(max, Math.max(min, base + d))));
  };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-label text-ink-2">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={`Kurangi ${label}`}
          onClick={() => step(-1)}
          className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-btn border-[1.5px] border-line bg-card text-mid active:bg-tint"
        >
          <Minus size={20} strokeWidth={2} />
        </button>
        <div className="relative min-w-0 flex-1">
          <input
            id={id}
            inputMode="numeric"
            pattern="[0-9]*"
            value={value}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
            className="input h-[52px] pr-16 text-center text-[20px] font-semibold text-deep"
          />
          {unit && (
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-small text-ink-2">{unit}</span>
          )}
        </div>
        <button
          type="button"
          aria-label={`Tambah ${label}`}
          onClick={() => step(1)}
          className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-btn border-[1.5px] border-line bg-card text-mid active:bg-tint"
        >
          <Plus size={20} strokeWidth={2} />
        </button>
      </div>
      {help && <p className="mt-1.5 text-small text-ink-2">{help}</p>}
    </div>
  );
}
