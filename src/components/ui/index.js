// TaskFlow design system: small reusable components built on the Tailwind tokens.
'use client';
import { useId, useState } from 'react';

const variants = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 disabled:bg-brand-500/50',
  secondary:
    'bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-600 dark:hover:bg-slate-700',
  danger: 'bg-danger-600 text-white hover:bg-red-800',
  ghost: 'text-slate-700 hover:bg-slate-200 dark:text-slate-200 dark:hover:bg-slate-800',
};

export function Button({ variant = 'primary', loading = false, className = '', children, ...props }) {
  return (
    <button
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors active:scale-[0.98] disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      disabled={loading || props.disabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Spinner small />}
      {children}
    </button>
  );
}

// Two-step delete: the first click asks for confirmation (microinteraction).
export function ConfirmButton({ onConfirm, children = 'Delete', label, loading }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <Button variant="ghost" className="text-danger-600 dark:text-red-400" onClick={() => setAsking(true)} aria-label={label}>
        {children}
      </Button>
    );
  }
  return (
    <span className="inline-flex items-center gap-1" role="group" aria-label="Confirm deletion">
      <Button variant="danger" loading={loading} onClick={() => { onConfirm(); setAsking(false); }}>
        Confirm
      </Button>
      <Button variant="secondary" onClick={() => setAsking(false)}>
        Cancel
      </Button>
    </span>
  );
}

export function Spinner({ small = false, label = 'Loading' }) {
  return (
    <span
      role="status"
      aria-label={label}
      className={`inline-block animate-spin rounded-full border-2 border-current border-r-transparent ${small ? 'size-4' : 'size-8 text-brand-600'}`}
    />
  );
}

export function Card({ className = '', children, ...props }) {
  return (
    <section
      className={`rounded-card bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6 dark:bg-slate-900 dark:ring-slate-800 ${className}`}
      {...props}
    >
      {children}
    </section>
  );
}

const badgeColors = {
  planned: 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100',
  active: 'bg-blue-100 text-blue-900 dark:bg-blue-900 dark:text-blue-100',
  on_hold: 'bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-100',
  completed: 'bg-green-100 text-green-900 dark:bg-green-900 dark:text-green-100',
  todo: 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100',
  in_progress: 'bg-blue-100 text-blue-900 dark:bg-blue-900 dark:text-blue-100',
  done: 'bg-green-100 text-green-900 dark:bg-green-900 dark:text-green-100',
  high: 'bg-red-100 text-red-900 dark:bg-red-900 dark:text-red-100',
  medium: 'bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-100',
  low: 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100',
  admin: 'bg-purple-100 text-purple-900 dark:bg-purple-900 dark:text-purple-100',
  member: 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100',
};

export function Badge({ value }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeColors[value] || badgeColors.todo}`}>
      {String(value).replace('_', ' ')}
    </span>
  );
}

const fieldClass =
  'mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 aria-[invalid=true]:border-danger-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100';

// Label + control + error message, wired with aria attributes.
export function Field({ label, error, hint, children }) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {children({ id, className: fieldClass, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy })}
      {hint && !error && (
        <p id={hintId} className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-xs font-medium text-danger-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

export function ErrorMessage({ error, onRetry }) {
  if (!error) return null;
  return (
    <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100">
      <p>{error.message || 'Something went wrong'}</p>
      {onRetry && (
        <button className="mt-2 font-semibold underline" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ children }) {
  return <p className="py-8 text-center text-sm text-slate-600 dark:text-slate-400">{children}</p>;
}

export function Pagination({ page, pageSize, total, onChange }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-between gap-2 text-sm">
      <p className="text-slate-600 dark:text-slate-400">
        Page {page} of {pages} · {total} result{total === 1 ? '' : 's'}
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </Button>
        <Button variant="secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          Next
        </Button>
      </div>
    </nav>
  );
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{description}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}

export function Modal({ title, open, onClose, children }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 sm:items-center"
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className="max-h-[90vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-lg sm:rounded-2xl dark:bg-slate-900"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="modal-title" className="text-lg font-semibold">
            {title}
          </h2>
          <button onClick={onClose} aria-label="Close dialog" className="rounded p-1 text-xl leading-none hover:bg-slate-200 dark:hover:bg-slate-800">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
