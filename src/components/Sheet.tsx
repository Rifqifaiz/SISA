import type { ReactNode } from 'react';
import { X } from 'lucide-react';

/** Bottom sheet di dalam bingkai HP. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <div aria-hidden onClick={onClose} className="absolute inset-0 animate-fade bg-deep/40" />
      <div className="relative max-h-[85%] animate-slide-up overflow-y-auto rounded-t-sheet bg-card px-5 pb-6 pt-3 shadow-lift">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" aria-hidden />
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-h2 text-deep">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="grid h-11 w-11 place-items-center rounded-full text-ink-2 active:bg-tint"
          >
            <X size={22} strokeWidth={2} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
