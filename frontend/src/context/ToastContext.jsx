import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '../lib/format';

const ToastContext = createContext(null);

const STYLES = {
  success: { icon: CheckCircle2, tone: 'text-emerald-600 bg-emerald-50' },
  error: { icon: AlertCircle, tone: 'text-rose-600 bg-rose-50' },
  info: { icon: Info, tone: 'text-brand-600 bg-brand-50' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const counter = useRef(0);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const push = useCallback(
    (message, type = 'success') => {
      counter.current += 1;
      const id = counter.current;
      setToasts((list) => [...list.slice(-3), { id, message, type }]);
      setTimeout(() => dismiss(id), 4200);
    },
    [dismiss]
  );

  const api = useMemo(
    () => ({
      success: (m) => push(m, 'success'),
      error: (m) => push(m, 'error'),
      info: (m) => push(m, 'info'),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:items-end sm:px-6" aria-live="polite">
        {toasts.map((toast) => {
          const { icon: Icon, tone } = STYLES[toast.type];
          return (
            <div
              key={toast.id}
              role="status"
              className="pointer-events-auto flex w-full max-w-sm animate-fade-up items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl"
            >
              <span className={cn('mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full', tone)}>
                <Icon size={16} />
              </span>
              <p className="flex-1 pt-0.5 text-sm font-medium text-slate-700">{toast.message}</p>
              <button onClick={() => dismiss(toast.id)} aria-label="Dismiss" className="text-slate-400 hover:text-slate-700">
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
