'use client';
import { useState } from 'react';
import { useUiStore } from '@/store/ui-store';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const { notifications, unread, connection, markAllRead, clearNotifications } = useUiStore();

  return (
    <div className="relative">
      <button
        onClick={() => {
          setOpen(!open);
          markAllRead();
        }}
        aria-expanded={open}
        aria-label={`Notifications, ${unread} unread, real-time connection ${connection}`}
        className="relative rounded-lg px-3 py-2 text-sm hover:bg-slate-200 dark:hover:bg-slate-800"
      >
        <span aria-hidden="true">🔔</span>
        <span
          aria-hidden="true"
          className={`absolute bottom-1 left-1 size-2 rounded-full ${connection === 'online' ? 'bg-green-500' : connection === 'polling' ? 'bg-amber-500' : 'bg-slate-400'}`}
        />
        {unread > 0 && (
          <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 rounded-full bg-danger-600 px-1.5 text-xs text-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-80 max-w-[calc(100vw-1rem)] rounded-lg bg-white p-3 shadow-lg ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold">Real-time notifications</p>
            <button onClick={clearNotifications} className="text-xs underline">
              Clear
            </button>
          </div>
          {notifications.length === 0 ? (
            <p className="text-sm text-slate-600 dark:text-slate-400">No notifications yet.</p>
          ) : (
            <ul className="max-h-72 space-y-2 overflow-y-auto">
              {notifications.map((n) => (
                <li key={n.id} className="rounded bg-slate-100 p-2 text-sm dark:bg-slate-800">
                  <p className="font-medium">{n.title}</p>
                  <p className="text-slate-700 dark:text-slate-300">{n.text}</p>
                  <time className="text-xs text-slate-500 dark:text-slate-400" dateTime={n.at}>
                    {new Date(n.at).toLocaleTimeString()}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
