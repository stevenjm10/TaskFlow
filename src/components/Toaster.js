'use client';
import { useUiStore } from '@/store/ui-store';

// Accessible feedback messages: announced by screen readers through aria-live.
export default function Toaster() {
  const toasts = useUiStore((s) => s.toasts);
  const dismiss = useUiStore((s) => s.dismissToast);
  return (
    <div aria-live="polite" className="fixed inset-x-2 bottom-2 z-50 flex flex-col items-center gap-2 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:items-end">
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.kind === 'error' ? 'alert' : 'status'}
          className={`flex w-full max-w-sm items-start justify-between gap-3 rounded-lg px-4 py-3 text-sm text-white shadow-lg ${t.kind === 'error' ? 'bg-danger-600' : 'bg-slate-900 dark:bg-slate-700'}`}
        >
          <span>{t.message}</span>
          <button onClick={() => dismiss(t.id)} aria-label="Dismiss message" className="font-bold">
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
