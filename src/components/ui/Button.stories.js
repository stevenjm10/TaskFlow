import { fn } from 'storybook/test';
import { Button } from './index';

/** Primary action component. `loading` shows a spinner, disables the button and sets `aria-busy`. */
const meta = {
  title: 'Design system/Buttons/Button',
  component: Button,
  args: {
    children: 'Save project',
    variant: 'primary',
    loading: false,
    disabled: false,
    onClick: fn(),
  },
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'danger', 'ghost'] },
  },
};
export default meta;

export const Primary = {};

export const Secondary = { args: { variant: 'secondary', children: 'Cancel' } };

export const Danger = { args: { variant: 'danger', children: 'Delete project' } };

export const Ghost = { args: { variant: 'ghost', children: 'More options' } };

export const Loading = { args: { loading: true, children: 'Saving…' } };

export const Disabled = { args: { disabled: true } };

/** Every variant and state side by side. */
export const AllVariants = {
  render: (args) => (
    <div className="flex flex-wrap items-center gap-3">
      {['primary', 'secondary', 'danger', 'ghost'].map((variant) => (
        <Button key={variant} {...args} variant={variant}>
          {variant}
        </Button>
      ))}
      <Button {...args} loading>
        Loading
      </Button>
      <Button {...args} disabled>
        Disabled
      </Button>
    </div>
  ),
};

export const AllVariantsDark = {
  ...AllVariants,
  globals: { theme: 'dark' },
};
