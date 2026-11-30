'use client';
// CSR: interactive screen; data is requested from the browser with TanStack Query.
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useMe, useProjects, useApiMutation } from '@/lib/queries';
import { Badge, Button, Card, ConfirmButton, EmptyState, ErrorMessage, Modal, PageHeader, Pagination, Spinner } from '@/components/ui';
import ProjectForm from '@/components/forms/ProjectForm';

function useDebounced(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function ProjectsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // null | 'new' | project
  const q = useDebounced(search);

  const me = useMe();
  const projects = useProjects({ q, status, page, pageSize: 6 });

  const create = useApiMutation({ method: 'POST', url: '/api/projects', invalidate: [['projects']], success: 'Project created' });
  const update = useApiMutation({ method: 'PUT', url: (v) => `/api/projects/${v.id}`, invalidate: [['projects']], success: 'Project updated' });
  const remove = useApiMutation({ method: 'DELETE', url: (v) => `/api/projects/${v.id}`, invalidate: [['projects'], ['tasks']], success: 'Project deleted' });

  const saving = editing === 'new' ? create : update;

  function save(values) {
    const body = { ...values, due_date: values.due_date || null };
    const options = { onSuccess: () => setEditing(null) };
    if (editing === 'new') create.mutate({ body }, options);
    else update.mutate({ id: editing.id, body }, options);
  }

  const canEdit = (p) => me.data?.role === 'admin' || me.data?.id === p.owner_id;

  return (
    <>
      <PageHeader
        title="Projects"
        description="Search, filter and manage the team's projects."
        actions={<Button onClick={() => setEditing('new')}>New project</Button>}
      />

      <Card>
        <div className="flex flex-col gap-3 sm:flex-row" role="search">
          <label className="flex-1">
            <span className="sr-only">Search projects</span>
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name or description…"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800"
            />
          </label>
          <label>
            <span className="sr-only">Filter by status</span>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:w-48 dark:border-slate-600 dark:bg-slate-800"
            >
              <option value="">All statuses</option>
              <option value="planned">Planned</option>
              <option value="active">Active</option>
              <option value="on_hold">On hold</option>
              <option value="completed">Completed</option>
            </select>
          </label>
        </div>

        <div className="mt-4">
          {projects.isPending ? (
            <div className="flex justify-center py-8"><Spinner label="Loading projects" /></div>
          ) : projects.isError ? (
            <ErrorMessage error={projects.error} onRetry={() => projects.refetch()} />
          ) : projects.data.items.length === 0 ? (
            <EmptyState>No projects match your search.</EmptyState>
          ) : (
            <ul className={`grid gap-3 sm:grid-cols-2 lg:grid-cols-3 ${projects.isFetching ? 'opacity-70' : ''}`}>
              {projects.data.items.map((p) => {
                const progress = p.task_count ? Math.round((p.done_count / p.task_count) * 100) : 0;
                return (
                  <li key={p.id} className="flex flex-col rounded-lg border border-slate-200 p-4 dark:border-slate-700">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/projects/${p.id}`} className="font-semibold hover:underline">
                        {p.name}
                      </Link>
                      <Badge value={p.status} />
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">{p.description || 'No description'}</p>
                    <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                      Owner: {p.owner_name}
                      {p.due_date && ` · Due ${String(p.due_date).slice(0, 10)}`}
                    </p>
                    <div className="mt-2 h-2 rounded bg-slate-200 dark:bg-slate-800" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${p.name} progress`}>
                      <div className="h-2 rounded bg-green-600" style={{ width: `${progress}%` }} />
                    </div>
                    <p className="mt-1 text-xs">{p.done_count}/{p.task_count} tasks done</p>
                    <div className="mt-auto flex flex-wrap gap-1 pt-3">
                      {canEdit(p) && (
                        <Button variant="secondary" onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`}>
                          Edit
                        </Button>
                      )}
                      {me.data?.role === 'admin' && (
                        <ConfirmButton label={`Delete ${p.name}`} loading={remove.isPending} onConfirm={() => remove.mutate({ id: p.id })} />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {projects.data && (
            <Pagination page={page} pageSize={projects.data.pageSize} total={projects.data.total} onChange={setPage} />
          )}
        </div>
      </Card>

      <Modal open={editing !== null} title={editing === 'new' ? 'New project' : 'Edit project'} onClose={() => setEditing(null)}>
        <ProjectForm
          key={editing === 'new' ? 'new' : editing?.id}
          initial={editing === 'new' ? null : editing}
          onSubmit={save}
          submitting={saving.isPending}
          serverErrors={saving.error?.details}
        />
      </Modal>
    </>
  );
}
