import React from 'react';
import { Bell, CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';
import { ToastItem } from '../../types/queue';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-20 md:bottom-5 left-4 right-4 sm:left-auto sm:right-5 sm:w-96 z-50 flex flex-col gap-2.5 pointer-events-none"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => {
        const style =
          toast.type === 'turn_now'
            ? {
                border: 'border-emerald-300 bg-emerald-50 text-emerald-950',
                icon: <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />,
              }
            : toast.type === 'warning'
            ? {
                border: 'border-amber-300 bg-amber-50 text-amber-950',
                icon: <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />,
              }
            : toast.type === 'success'
            ? {
                border: 'border-indigo-200 bg-white text-slate-900',
                icon: <Bell className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />,
              }
            : {
                border: 'border-slate-200 bg-white text-slate-900',
                icon: <Info className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />,
              };

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border shadow-lg transition-all ${style.border}`}
          >
            {style.icon}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-tight">{toast.title}</p>
              <p className="text-xs opacity-85 mt-1 leading-relaxed">{toast.message}</p>
            </div>
            <button
              onClick={() => onDismiss(toast.id)}
              className="p-1 rounded-md opacity-60 hover:opacity-100 transition-opacity shrink-0"
              aria-label="Dismiss alert"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
