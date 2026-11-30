'use client';
// Global Zustand store shared by several components:
// ThemeToggle, NotificationBell, Toaster, RealtimeConnection and the forms.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

let nextId = 1;

export const useUiStore = create(
  persist(
    (set, get) => ({
      theme: 'light',
      toggleTheme: () => set({ theme: get().theme === 'dark' ? 'light' : 'dark' }),

      // Real-time notifications received through the WebSocket.
      notifications: [],
      unread: 0,
      connection: 'offline',
      setConnection: (connection) => set({ connection }),
      addNotification: (n) =>
        set((s) => ({ notifications: [{ id: nextId++, ...n }, ...s.notifications].slice(0, 20), unread: s.unread + 1 })),
      markAllRead: () => set({ unread: 0 }),
      clearNotifications: () => set({ notifications: [], unread: 0 }),

      // Short feedback messages (success / error) shown by the Toaster.
      toasts: [],
      toast: (message, kind = 'success') => {
        const id = nextId++;
        set((s) => ({ toasts: [...s.toasts, { id, message, kind }] }));
        setTimeout(() => get().dismissToast(id), 4000);
      },
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    }),
    {
      name: 'taskflow-ui',
      // Only the theme is persisted in localStorage.
      partialize: (state) => ({ theme: state.theme }),
    },
  ),
);
