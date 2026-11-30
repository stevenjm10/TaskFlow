'use client';
// CSR: project detail and its tasks (search, filters, pagination and CRUD).
import Link from 'next/link';
import { use, useState } from 'react';
import { useMe, useProject, useTasks, useUsers, useApiMutation } from '@/lib/queries';
import { Badge, Button, Card, ConfirmButton, EmptyState, ErrorMessage, Modal, PageHeader, Pagination, Spinner } from '@/components/ui';
import TaskForm from '@/components/forms/TaskForm';

const selectClass = 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800';

export default function ProjectDetailPage({ params }) {
  const { id } = use(params);
  const projectId = Number(id);
  const [filters, setFilters] = useState({ q: '', status: '', priority: '' });
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);

  const me = useMe();
  const project = useProject(projectId);
  const tasks = useTasks({ projectId, ...filters, page, pageSize: 8 });
  const users = useUsers();

  const invalidate = [['tasks'], ['projects']];
  const create = useApiMutation({ method: 'POST', url: '/api/tasks', invalidate, success: 'Task created' });
  const update = useApiMutation({ method: 'PUT', url: (v) => `/api/tasks/${v.id}`, invalidate, success: 'Task updated' });
  const remove = useApiMutation({ method: 'DELETE', url: (v) => `/api/tasks/${v.id}`, invalidate, success: 'Task deleted' });
  const saving = editing === 'new' ? create : update;

  function setFilter(name, value) {
    setFilters((f) => ({ ...f, [name]: value }));
    setPage(1);
  }

  function save(values) {
    const options = { onSuccess: () => setEditing(null) };
    if (editing === 'new') create.mutate({ body: { ...values, project_id: projectId } }, options);
    else update.mutate({ id: editing.id, body: values }, options);
  }

  if (project.isPending) return <div className="flex justify-center py-16"><Spinner label="Loading project" /></div>;
  if (project.isError) return <ErrorMessage error={project.error} onRetry={() => project.refetch()} />;

  const p = project.data;
  const canDelete = me.data?.role === 'admin' || me.data?.id === p.owner_id;

  return (
    <>
      <p className="mb-2 text-sm">
        <Link href="/projects" className="underline">← Projects</Link>
      </p>
      <PageHeader
        title={p.name}
        description={p.description || 'No description'}
        actions={<Button onClick={() => setEditing('new')}>New task</Button>}
      />
      <p className="-mt-3 mb-4 flex flex-wrap items-center gap-2 text-sm">
        <Badge value={p.status} /> Owner: {p.owner_name}
        {p.due_date && <span>· Due {String(p.due_date).slice(0, 10)}</span>}
      </p>

      <Card>
        <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]" role="search">
          <label>
            <span className="sr-only">Search tasks</span>
            <input type="search" placeholder="Search tasks…" value={filters.q} onChange={(e) => setFilter('q', e.target.value)} className={`${selectClass} w-full`} />
          </label>
          <label>
            <span className="sr-only">Filter by status</span>
            <select value={filters.status} onChange={(e) => setFilter('status', e.target.value)} className={`${selectClass} w-full`}>
              <option value="">All statuses</option>
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
            </select>
          </label>
          <label>
            <span className="sr-only">Filter by priority</span>
            <select value={filters.priority} onChange={(e) => setFilter('priority', e.target.value)} className={`${selectClass} w-full`}>
              <option value="">All priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </label>
        </div>

        <div className="mt-4">
          {tasks.isPending ? (
            <div className="flex justify-center py-8"><Spinner label="Loading tasks" /></div>
          ) : tasks.isError ? (
            <ErrorMessage error={tasks.error} onRetry={() => tasks.refetch()} />
          ) : tasks.data.items.length === 0 ? (
            <EmptyState>No tasks found.</EmptyState>
          ) : (
            <ul className={`divide-y divide-slate-200 dark:divide-slate-800 ${tasks.isFetching ? 'opacity-70' : ''}`}>
              {tasks.data.items.map((t) => (
                <li key={t.id} className="flex flex-col gap-2 py-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className={`font-medium ${t.status === 'done' ? 'text-slate-500 line-through' : ''}`}>
                      <span className="text-slate-500">#{t.id}</span> {t.title}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                      <Badge value={t.priority} />
                      {t.assignee_name ? `Assigned to ${t.assignee_name}` : 'Unassigned'}
                      {t.due_date && ` · Due ${String(t.due_date).slice(0, 10)}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    <label>
                      <span className="sr-only">Status of {t.title}</span>
                      <select
                        value={t.status}
                        onChange={(e) => update.mutate({ id: t.id, body: { status: e.target.value } })}
                        className={selectClass}
                      >
                        <option value="todo">To do</option>
                        <option value="in_progress">In progress</option>
                        <option value="done">Done</option>
                      </select>
                    </label>
                    <Button variant="secondary" onClick={() => setEditing(t)} aria-label={`Edit ${t.title}`}>Edit</Button>
                    {canDelete && <ConfirmButton label={`Delete ${t.title}`} onConfirm={() => remove.mutate({ id: t.id })} />}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {tasks.data && <Pagination page={page} pageSize={tasks.data.pageSize} total={tasks.data.total} onChange={setPage} />}
        </div>
      </Card>

      <Modal open={editing !== null} title={editing === 'new' ? 'New task' : 'Edit task'} onClose={() => setEditing(null)}>
        <TaskForm
          key={editing === 'new' ? 'new' : editing?.id}
          initial={editing === 'new' ? null : editing}
          users={users.data?.items || []}
          onSubmit={save}
          submitting={saving.isPending}
          serverErrors={saving.error?.details}
        />
      </Modal>
    </>
  );
}
