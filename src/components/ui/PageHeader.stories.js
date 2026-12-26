import { Button, PageHeader } from './index';

/** Page title, description and primary action. Stacks on mobile and aligns on wider screens. */
const meta = {
  title: 'Design system/Layout/PageHeader',
  component: PageHeader,
  parameters: { layout: 'padded' },
  args: {
    title: 'Projects',
    description: 'Every project of the team with its status and progress.',
  },
};
export default meta;

export const Default = {};

export const TitleOnly = { args: { description: '' } };

export const WithAction = {
  args: {
    actions: <Button>New project</Button>,
  },
};

export const Mobile = {
  ...WithAction,
  globals: { viewport: { value: 'mobile1', isRotated: false } },
};

export const WithActionDark = {
  ...WithAction,
  globals: { theme: 'dark' },
};
