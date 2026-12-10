import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

/**
 * Modern Web Guidance Native <dialog> component:
 * - Uses showModal() for native top-layer, inert background, Esc handling, and focus restoration.
 * - Omits redundant role="dialog" and aria-modal (provided natively).
 * - Progressive enhancement backdrop click light-dismiss fallback when closedby="any" isn't supported.
 */
export default function NativeDialog({ open, onClose, title, subtitle, children, maxWidth = 'max-w-2xl' }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  const isOutside = (e, el) => {
    const r = el.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        onClose?.();
      }}
      onPointerDown={(e) => {
        if (dialogRef.current) {
          pressedOutsideRef.current = isOutside(e, dialogRef.current);
        }
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && dialogRef.current && isOutside(e, dialogRef.current)) {
          dialogRef.current.close();
        }
        pressedOutsideRef.current = false;
      }}
      className="backdrop:bg-slate-900/60"
    >
      {open && (
        <div className={`mx-auto w-full ${maxWidth} overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl`}>
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-slate-50/70 px-6 py-4 no-print">
            <div>
              <h1 id={titleId} className="text-lg font-bold text-slate-900">
                {title}
              </h1>
              {subtitle && <p className="mt-0.5 text-sm text-slate-600">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close dialog"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="max-h-[78vh] overflow-y-auto px-6 py-5">{children}</div>
        </div>
      )}
    </dialog>
  );
}

