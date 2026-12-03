import { EmptyState } from './index';

/** Message shown when a list or a search has no results. */
const meta = {
  title: 'Design system/Feedback/EmptyState',
  component: EmptyState,
  args: { children: 'No projects yet. Create the first one.' },
  parameters: { layout: 'padded' },
};
export default meta;

export const Default = {};

export const NoSearchResults = { args: { children: 'No tasks match "library". Try another search.' } };

export const Dark = { globals: { theme: 'dark' } };
