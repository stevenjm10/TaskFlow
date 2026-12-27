// ISR: the page is prerendered at build time and regenerated in the background
// at most once every 30 seconds when a request arrives. The "generated at" time
// below changes only after a regeneration, which makes the update verifiable.
import PublicHeader from '@/components/PublicHeader';
import { getProjectsSummary } from '@/lib/data';
import { Badge, Card } from '@/components/ui';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';

export const revalidate = 30;
export const metadata = { title: 'Project status report' };

// Docker images are built without a database (each environment has its own),
// so during that build the page is prerendered empty; the first ISR regeneration
// at runtime replaces it with real data.
const buildWithoutDatabase =
  process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD && !process.env.DATABASE_URL;

export default async function ReportsPage() {
  const projects = buildWithoutDatabase ? [] : await getProjectsSummary();
  const generatedAt = new Date().toISOString();
  const totals = projects.reduce(
    (acc, p) => ({ tasks: acc.tasks + p.total_tasks, done: acc.done + p.done_tasks }),
    { tasks: 0, done: 0 },
  );

  return (
    <>
      <PublicHeader />
      <main id="main" className="mx-auto max-w-5xl px-4 py-6">
        <h1 className="text-2xl font-bold">Project status report</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Public summary of progress. {totals.done} of {totals.tasks} tasks completed.
        </p>
        {buildWithoutDatabase && (
          <p role="status" className="mt-4 text-sm text-slate-600 dark:text-slate-400">
            The report is being generated. Reload the page in a few seconds.
          </p>
        )}
        <Card className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Progress by project</caption>
            <thead className="border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th scope="col" className="py-2 pr-2">Project</th>
                <th scope="col" className="py-2 pr-2">Status</th>
                <th scope="col" className="py-2 pr-2">Tasks done</th>
                <th scope="col" className="py-2">Progress</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.id} className="border-b border-slate-100 dark:border-slate-800">
                  <td className="py-2 pr-2">{p.name}</td>
                  <td className="py-2 pr-2"><Badge value={p.status} /></td>
                  <td className="py-2 pr-2">{p.done_tasks}/{p.total_tasks}</td>
                  <td className="py-2">{p.progress}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
          Rendering: ISR (revalidate = 30 s) · generated at <time dateTime={generatedAt}>{generatedAt}</time>
        </p>
      </main>
    </>
  );
}
