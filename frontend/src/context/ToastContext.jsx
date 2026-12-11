import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ToastContext = createContext(null);
const VISIBLE_MS = 3500;
let nextId = 0;

/** Small notifications that slide in at the bottom of the screen and leave on their own. */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const show = useCallback((message, tone = 'ok') => {
    nextId += 1;
    const id = nextId;
    setToasts((list) => [...list, { id, message, tone }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), VISIBLE_MS);
  }, []);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`toast-in pointer-events-auto flex items-center gap-3 rounded-2xl px-5 py-3 font-semibold text-paper shadow-2xl ${
              t.tone === 'error' ? 'bg-stamp-dark' : 'bg-ink'
            }`}
          >
            <span aria-hidden className={t.tone === 'error' ? '' : 'text-[#7ee2a8]'}>
              {t.tone === 'error' ? '!' : '✓'}
            </span>
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

const silent = { show: () => {} };

/** Outside a provider (e.g. a component rendered alone in a test) toasts are silently skipped. */
export function useToast() {
  return useContext(ToastContext) ?? silent;
}
