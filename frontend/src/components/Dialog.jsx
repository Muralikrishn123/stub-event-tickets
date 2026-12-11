import { useEffect } from 'react';

/** A centred pop-up (bottom sheet on phones). Escape or clicking outside closes it. */
export default function Dialog({ title, onClose, children, wide = false }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        className={`fade-up max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-paper p-6 shadow-2xl sm:rounded-3xl sm:p-8 ${wide ? 'max-w-2xl' : 'max-w-xl'}`}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 id="dialog-title" className="text-2xl font-extrabold tracking-tight">
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="px-2 text-2xl leading-none text-ink-soft hover:text-ink">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
