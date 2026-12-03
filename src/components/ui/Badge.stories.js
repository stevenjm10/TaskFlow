import { Badge } from './index';

const groups = {
  'Project status': ['planned', 'active', 'on_hold', 'completed'],
  'Task status': ['todo', 'in_progress', 'done'],
  Priority: ['low', 'medium', 'high'],
  Role: ['member', 'admin'],
};

/** Coloured label for statuses, priorities and roles. Unknown values fall back to the `todo` colour. */
const meta = {
  title: 'Design system/Feedback/Badge',
  component: Badge,
  args: { value: 'active' },
  argTypes: {
    value: { control: 'select', options: Object.values(groups).flat() },
  },
};
export default meta;

export const Default = {};

export const Unknown = { args: { value: 'archived' } };

/** Every value used in TaskFlow, grouped by meaning. */
export const AllValues = {
  render: () => (
    <dl className="grid gap-3">
      {Object.entries(groups).map(([group, values]) => (
        <div key={group} className="flex flex-wrap items-center gap-2">
          <dt className="w-32 text-sm font-medium">{group}</dt>
          {values.map((value) => (
            <dd key={value}>
              <Badge value={value} />
            </dd>
          ))}
        </div>
      ))}
    </dl>
  ),
};

export const AllValuesDark = {
  ...AllValues,
  globals: { theme: 'dark' },
};
