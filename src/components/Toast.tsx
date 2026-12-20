import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useSisa } from '../store/SisaContext';
import { cx } from '../lib/format';

export function Toast({ fixed = false }: { fixed?: boolean }) {
  const { toast } = useSisa();
  if (!toast) return null;

  return (
    <div
      className={cx(
        'pointer-events-none z-[70] flex justify-center px-4',
        fixed ? 'fixed inset-x-0 bottom-5' : 'absolute inset-x-0 bottom-[84px]',
      )}
    >
      <div
        key={toast.id}
        role="status"
        aria-live="polite"
        className={cx(
          'flex max-w-md animate-toast-in items-center gap-2.5 rounded-btn px-4 py-3 text-small font-medium text-white shadow-lift',
          toast.tone === 'warn' ? 'bg-warn text-deep' : 'bg-deep text-white',
        )}
      >
        {toast.tone === 'warn' ? (
          <AlertTriangle size={18} className="shrink-0 text-deep" aria-hidden="true" />
        ) : (
          <CheckCircle2 size={18} className="shrink-0 text-light" aria-hidden="true" />
        )}
        <span>{toast.message}</span>
      </div>
    </div>
  );
}
