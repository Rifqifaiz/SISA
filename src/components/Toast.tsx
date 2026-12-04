import { CheckCircle2 } from 'lucide-react';
import { useSisa } from '../store/SisaContext';

export function Toast() {
  const { toast } = useSisa();
  if (!toast) return null;
  return (
    <div className="pointer-events-none absolute inset-x-5 bottom-[92px] z-[60] flex justify-center">
      <div
        key={toast.id}
        role="status"
        aria-live="polite"
        className="flex animate-toast-in items-center gap-3 rounded-btn bg-deep px-4 py-3 text-body text-white shadow-lift"
      >
        <CheckCircle2 size={20} className="shrink-0 text-light" strokeWidth={2} />
        <span>{toast.message}</span>
      </div>
    </div>
  );
}
