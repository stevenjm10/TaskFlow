// SSR: this page is generated on the server on every request, with data
// queried from PostgreSQL during that request (it depends on the session cookie).
import Link from 'next/link';
import { currentUser } from '@/lib/http';
import { getDashboardStats, getProjectsSummary } from '@/lib/data';
import { Badge, Card, PageHeader } from '@/components/ui';

export const metadata = { title: 'Dashboard' };
export const dynamic = 'force-dynamic';

function Indicator({ label, value, tone = 'text-slate-900 dark:text-slate-100' }) {
  return (
    <Card className="!p-4">
      <p className="text-sm text-slate-600 dark:text-slate-400">{label}</p>
      <p className={`mt-1 text-3xl font-bold ${tone}`}>{value}</p>
    </Card>
  );
}

export default async function DashboardPage() {
  const user = await currentUser();
  const [stats, projects] = await Promise.all([getDashboardStats(user.id), getProjectsSummary()]);
  const renderedAt = new Date().toISOString();
  const completion = stats.total_tasks ? Math.round((stats.done_tasks / stats.total_tasks) * 100) : 0;

  return (
    <>
      <PageHeader title={`Hello, ${user.name}`} description="Summary of projects and tasks." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Indicator label="Projects" value={stats.total_projects} />
        <Indicator label="Active projects" value={stats.active_projects} tone="text-brand-600 dark:text-brand-100" />
        <Indicator label="Overdue tasks" value={stats.overdue_tasks} tone="text-danger-600 dark:text-red-400" />
        <Indicator label="My open tasks" value={stats.my_open_tasks} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card>
          <h2 className="font-semibold">Tasks by status</h2>
          <dl className="mt-3 space-y-2 text-sm">
            {[
              ['To do', stats.todo_tasks, 'bg-slate-400'],
              ['In progress', stats.in_progress_tasks, 'bg-brand-500'],
              ['Done', stats.done_tasks, 'bg-green-600'],
            ].map(([label, value, color]) => (
              <div key={label}>
                <div className="flex justify-between">
                  <dt>{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
                <div className="mt-1 h-2 rounded bg-slate-200 dark:bg-slate-800" aria-hidden="true">
                  <div className={`h-2 rounded ${color}`} style={{ width: `${stats.total_tasks ? (value / stats.total_tasks) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm">
            Overall completion: <strong>{completion}%</strong>
          </p>
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="font-semibold">Project progress</h2>
          <ul className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
            {projects.map((p) => (
              <li key={p.id} className="flex flex-col gap-1 py-2 sm:flex-row sm:items-center sm:justify-between">
                <Link href={`/projects/${p.id}`} className="font-medium hover:underline">
                  {p.name}
                </Link>
                <div className="flex items-center gap-3 text-sm">
                  <Badge value={p.status} />
                  <span>
                    {p.done_tasks}/{p.total_tasks} tasks · {p.progress}%
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <p className="mt-6 text-xs text-slate-500 dark:text-slate-400">
        Rendering: SSR · HTML generated on the server at <time dateTime={renderedAt}>{renderedAt}</time>
      </p>
    </>
  );
}
