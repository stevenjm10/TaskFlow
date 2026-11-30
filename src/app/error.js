'use client';
// Interface error boundary: shows a friendly message, never technical details.
export default function Error({ reset }) {
  return (
    <main id="main" className="mx-auto max-w-lg p-6 text-center">
      <h1 className="text-xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">The page could not be displayed. Please try again.</p>
      <button onClick={() => reset()} className="mt-4 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white">
        Try again
      </button>
    </main>
  );
}
