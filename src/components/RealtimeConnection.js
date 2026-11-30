'use client';
// Opens the WebSocket (/ws), stores incoming notifications in Zustand and
// invalidates the TanStack Query cache so every screen shows fresh data.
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
    let closed = false;

    function connect() {
      const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
      socket = new WebSocket(`${protocol}://${window.location.host}/ws`);
      setConnection('connecting');
      socket.onopen = () => {
        retry = 0;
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
        queryClient.invalidateQueries({ queryKey: event.type.startsWith('task') ? ['tasks'] : ['projects'] });
        if (event.type.startsWith('task')) queryClient.invalidateQueries({ queryKey: ['projects'] });
        router.refresh(); // refreshes server-rendered data (SSR dashboard)
      };
      socket.onclose = () => {
        setConnection('offline');
        if (closed) return;
        retry += 1;
        timer = setTimeout(connect, Math.min(30_000, 1000 * 2 ** retry));
      };
    }

    connect();
    return () => {
      closed = true;
      clearTimeout(timer);
      socket?.close();
    };
  }, [queryClient, router, addNotification, setConnection]);

  return null;
}
