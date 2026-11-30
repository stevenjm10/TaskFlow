'use client';
import { useUiStore } from '@/store/ui-store';

export default function ThemeToggle() {
  const theme = useUiStore((s) => s.theme);
  const toggle = useUiStore((s) => s.toggleTheme);
  const dark = theme === 'dark';
  return (
    <button
      onClick={toggle}
      aria-pressed={dark}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="rounded-lg px-3 py-2 text-sm hover:bg-slate-200 dark:hover:bg-slate-800"
    >
      <span aria-hidden="true">{dark ? '☀' : '☾'}</span>
      <span className="ml-1 hidden md:inline">{dark ? 'Light' : 'Dark'}</span>
    </button>
  );
}
