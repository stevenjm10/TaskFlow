'use client';
// Opens the WebSocket (/ws) with a short-lived token, stores incoming notifications in
// Zustand and invalidates the TanStack Query cache so every screen shows fresh data.
// Falls back to periodic refresh when the WebSocket cannot be reached.
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useUiStore } from '@/store/ui-store';

const labels = {
  'project.created': 'Project created',
  'project.updated': 'Project updated',
  'project.deleted': 'Project deleted',
  'task.created': 'Task created',
  'task.updated': 'Task updated',
  'task.deleted': 'Task deleted',
};

export default function RealtimeConnection() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const addNotification = useUiStore((s) => s.addNotification);
  const setConnection = useUiStore((s) => s.setConnection);

  useEffect(() => {
    let socket;
    let retry = 0;
    let timer;
    let pollTimer;
    let closed = false;

    function refreshData() {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      router.refresh();
    }

    // Fallback when the WebSocket is not reachable (e.g. no HTTPS listener on the
    // load balancer): refresh the data periodically instead of in real time.
    function startPolling() {
      if (pollTimer) return;
      setConnection('polling');
      pollTimer = setInterval(refreshData, 15_000);
    }

    async function connect() {
      let target;
      try {
        const res = await fetch('/api/realtime/token', { credentials: 'same-origin', cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const { token, url } = await res.json();
        const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
        const base = url || `${protocol}://${window.location.host}/ws`;
        target = `${base}?token=${encodeURIComponent(token)}`;
      } catch {
        scheduleReconnect();
        return;
      }
      if (closed) return;
      socket = new WebSocket(target);
      setConnection('connecting');
      socket.onopen = () => {
        retry = 0;
        clearInterval(pollTimer);
        pollTimer = null;
        setConnection('online');
      };
      socket.onmessage = (message) => {
        let event;
        try {
          event = JSON.parse(message.data);
        } catch {
          return;
        }
        if (!labels[event.type]) return;
        const p = event.payload || {};
        addNotification({
          title: labels[event.type],
          text: `${p.title || p.name || ''}${p.status ? ` → ${p.status.replace('_', ' ')}` : ''}${p.by ? ` (by ${p.by})` : ''}`,
          at: event.at,
        });
        refreshData();
      };
      socket.onclose = () => {
        if (closed) return;
        setConnection('offline');
        scheduleReconnect();
      };
    }

    function scheduleReconnect() {
      if (closed) return;
      retry += 1;
      if (retry >= 3) startPolling();
      timer = setTimeout(connect, Math.min(30_000, 1000 * 2 ** retry));
    }

    connect();
    return () => {
      closed = true;
      clearTimeout(timer);
      clearInterval(pollTimer);
      socket?.close();
    };
  }, [queryClient, router, addNotification, setConnection]);

  return null;
}
