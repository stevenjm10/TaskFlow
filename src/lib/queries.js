'use client';
// TanStack Query hooks: queries (with cache keys) and mutations that invalidate the cache.
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api-client';
import { useUiStore } from '@/store/ui-store';

const qs = (params) =>
  new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)).toString();

export function useMe() {
  return useQuery({ queryKey: ['me'], queryFn: () => api('/api/auth/me').then((r) => r.user), staleTime: 300_000 });
}

export function useProjects(params) {
  return useQuery({
    queryKey: ['projects', 'list', params],
    queryFn: () => api(`/api/projects?${qs(params)}`),
    placeholderData: keepPreviousData,
  });
}

export function useProject(id) {
  return useQuery({ queryKey: ['projects', 'detail', id], queryFn: () => api(`/api/projects/${id}`) });
}

export function useTasks(params) {
  return useQuery({
    queryKey: ['tasks', params],
    queryFn: () => api(`/api/tasks?${qs(params)}`),
    placeholderData: keepPreviousData,
  });
}

export function useUsers() {
  return useQuery({ queryKey: ['users'], queryFn: () => api('/api/users?pageSize=50') });
}

// Generic mutation: shows feedback and invalidates the affected cache entries.
export function useApiMutation({ method, url, invalidate, success }) {
  const queryClient = useQueryClient();
  const toast = useUiStore((s) => s.toast);
  return useMutation({
    mutationFn: (vars) => api(typeof url === 'function' ? url(vars) : url, { method, body: vars?.body }),
    onSuccess: () => {
      for (const key of invalidate) queryClient.invalidateQueries({ queryKey: key });
      if (success) toast(success);
    },
    onError: (error) => toast(error.message, 'error'),
  });
}
