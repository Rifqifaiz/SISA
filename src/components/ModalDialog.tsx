import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalDialogProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  maxWidthClass?: string;
}

/**
 * Dialog modal native <dialog> mengikuti Modern Web Guidance:
 * - showModal() untuk fokus terperangkap, backdrop inert, dan tombol Esc bawaan
 * - closedby="any" dengan fallback cek posisi pointer untuk Safari/peramban lama
 */
export function ModalDialog({
  open,
  title,
  subtitle,
  onClose,
  children,
  maxWidthClass = 'w-[min(92vw,540px)]',
}: ModalDialogProps) {
  const ref = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onCloseRef.current();
    };

    dialog.addEventListener('close', handleClose);

    // Fallback light-dismiss bila peramban belum mendukung closedby="any"
    let cleanupFallback: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const rect = dialog.getBoundingClientRect();
        return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
      };
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e) && dialog.open) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupFallback?.();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="backdrop:bg-deep/50"
    >
      {open && (
        <div
          className={`${maxWidthClass} flex max-h-[86dvh] flex-col overflow-hidden rounded-sheet border border-line bg-card text-ink shadow-lift animate-pop`}
        >
          <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
            <div className="min-w-0">
              <h1 id={titleId} className="text-h2 text-deep">
                {title}
              </h1>
              {subtitle && <p className="mt-0.5 text-small text-ink-2">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              aria-label="Tutup dialog"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 transition hover:bg-tint active:bg-tint"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <div className="scroll-area overflow-y-auto px-5 py-4">{children}</div>
        </div>
      )}
    </dialog>
  );
}
