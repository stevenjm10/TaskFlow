// SSG: generated once during `next build`; the build time below never changes
// until the next build.
import PublicHeader from '@/components/PublicHeader';
import { Card } from '@/components/ui';

export const dynamic = 'force-static';
export const metadata = { title: 'About' };

const renderingMap = [
  ['/about', 'SSG', 'Server, at build time', 'Only with a new build'],
  ['/reports', 'ISR', 'Server, at build time and in the background', 'Every 30 s when visited'],
  ['/dashboard', 'SSR', 'Server, on every request', 'Each request / WebSocket event (router.refresh)'],
  ['/projects, /projects/[id]', 'CSR', 'Browser (TanStack Query)', 'Cache invalidation after mutations and events'],
  ['jamstack/dist', 'Jamstack', 'Prebuilt HTML + browser call to /api/public/stats', 'Rebuild or live API call'],
];

export default function AboutPage() {
  const builtAt = new Date().toISOString();
  return (
    <>
      <PublicHeader />
      <main id="main" className="mx-auto max-w-5xl space-y-4 px-4 py-6">
        <h1 className="text-2xl font-bold">About TaskFlow</h1>
        <p>
          TaskFlow is a project management application where teams create projects, split them into tasks, assign
          people, follow their status and receive real-time notifications.
        </p>
        <Card>
          <h2 className="font-semibold">Rendering map</h2>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th scope="col" className="py-2 pr-2">Route</th>
                  <th scope="col" className="py-2 pr-2">Strategy</th>
                  <th scope="col" className="py-2 pr-2">Where it runs</th>
                  <th scope="col" className="py-2">How it updates</th>
                </tr>
              </thead>
              <tbody>
                {renderingMap.map((row) => (
                  <tr key={row[0]} className="border-b border-slate-100 dark:border-slate-800">
                    {row.map((cell) => <td key={cell} className="py-2 pr-2">{cell}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Rendering: SSG · built at <time dateTime={builtAt}>{builtAt}</time>
        </p>
      </main>
    </>
  );
}
