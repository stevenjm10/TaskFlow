import Link from 'next/link';
import ThemeToggle from './ThemeToggle';

export default function PublicHeader() {
  return (
    <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2">
        <Link href="/" className="text-lg font-bold text-brand-600 dark:text-brand-100">TaskFlow</Link>
        <nav aria-label="Public">
          <ul className="flex flex-wrap items-center gap-1 text-sm">
            <li><Link className="rounded px-2 py-2 hover:bg-slate-100 dark:hover:bg-slate-800" href="/reports">Reports</Link></li>
            <li><Link className="rounded px-2 py-2 hover:bg-slate-100 dark:hover:bg-slate-800" href="/about">About</Link></li>
            <li><Link className="rounded px-2 py-2 hover:bg-slate-100 dark:hover:bg-slate-800" href="/demos/chakra">Chakra UI</Link></li>
            <li><Link className="rounded px-2 py-2 hover:bg-slate-100 dark:hover:bg-slate-800" href="/demos/mui">Material UI</Link></li>
            <li><Link className="rounded px-2 py-2 hover:bg-slate-100 dark:hover:bg-slate-800" href="/dashboard">App</Link></li>
            <li><ThemeToggle /></li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
