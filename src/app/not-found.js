import Link from 'next/link';

export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-lg p-6 text-center">
      <h1 className="text-xl font-bold">Page not found</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">The page you are looking for does not exist.</p>
      <Link href="/" className="mt-4 inline-block underline">Go to the start page</Link>
    </main>
  );
}
