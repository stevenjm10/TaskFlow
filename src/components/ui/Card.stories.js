import { Badge, Card } from './index';

/** Container with the `rounded-card` token, used by the dashboard and the lists. */
const meta = {
  title: 'Design system/Layout/Card',
  component: Card,
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
};
export default meta;

export const Default = {
  args: {
    children: <p className="text-sm">A card groups related content.</p>,
  },
};

/** Indicator card as on the SSR dashboard. */
export const Indicator = {
  render: () => (
    <Card>
      <p className="text-sm text-slate-600 dark:text-slate-400">Overdue tasks</p>
      <p className="mt-1 text-3xl font-bold">3</p>
    </Card>
  ),
};

/** Project card with status and progress bar. */
export const Project = {
  render: () => (
    <Card>
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-semibold">University website redesign</h2>
        <Badge value="active" />
      </div>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">3 of 5 tasks done</p>
      <div
        className="mt-3 h-2 rounded-full bg-slate-200 dark:bg-slate-700"
        role="progressbar"
        aria-label="Project progress"
        aria-valuenow={60}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-2 w-3/5 rounded-full bg-brand-600" />
      </div>
    </Card>
  ),
};

export const ProjectDark = {
  ...Project,
  globals: { theme: 'dark' },
};
