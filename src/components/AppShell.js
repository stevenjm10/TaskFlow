'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import ThemeToggle from './ThemeToggle';
import NotificationBell from './NotificationBell';
import RealtimeConnection from './RealtimeConnection';
import { api } from '@/lib/api-client';

export default function AppShell({ user, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const links = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/projects', label: 'Projects' },
    ...(user.role === 'admin' ? [{ href: '/users', label: 'Users' }] : []),
    { href: '/reports', label: 'Reports' },
    { href: '/about', label: 'About' },
  ];

  async function logout() {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen">
      <RealtimeConnection />
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2">
          <div className="flex items-center gap-2">
            <button
              className="rounded-lg px-2 py-2 md:hidden hover:bg-slate-200 dark:hover:bg-slate-800"
              aria-expanded={menuOpen}
              aria-controls="main-nav"
              aria-label="Open navigation menu"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              ☰
            </button>
            <Link href="/dashboard" className="text-lg font-bold text-brand-600 dark:text-brand-100">
              TaskFlow
            </Link>
          </div>
          <nav id="main-nav" aria-label="Main" className={`${menuOpen ? 'block' : 'hidden'} absolute inset-x-0 top-full border-b border-slate-200 bg-white p-2 md:static md:block md:border-0 md:bg-transparent md:p-0 dark:border-slate-800 dark:bg-slate-900 md:dark:bg-transparent`}>
            <ul className="flex flex-col gap-1 md:flex-row">
              {links.map((l) => {
                const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      onClick={() => setMenuOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      className={`block rounded-lg px-3 py-2 text-sm font-medium ${active ? 'bg-brand-50 text-brand-700 dark:bg-slate-800 dark:text-brand-100' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                    >
                      {l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="flex items-center gap-1">
            <NotificationBell />
            <ThemeToggle />
            <span className="hidden text-sm lg:inline" title={user.email}>
              {user.name} · {user.role}
            </span>
            <button onClick={logout} className="rounded-lg px-3 py-2 text-sm hover:bg-slate-200 dark:hover:bg-slate-800">
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 py-6">
        {children}
      </main>
    </div>
  );
}
