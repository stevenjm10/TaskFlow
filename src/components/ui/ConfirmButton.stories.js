import { expect, fn } from 'storybook/test';
import { ConfirmButton } from './index';

/** Two-step delete: the first click asks for confirmation, the second one runs `onConfirm`. */
const meta = {
  title: 'Design system/Buttons/ConfirmButton',
  component: ConfirmButton,
  args: {
    children: 'Delete',
    label: 'Delete task "Deploy staging server"',
    loading: false,
    onConfirm: fn(),
  },
};
export default meta;

export const Idle = {};

/** State after the first click: Confirm and Cancel are shown. */
export const Asking = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /delete task/i }));
    await expect(canvas.getByRole('group', { name: 'Confirm deletion' })).toBeVisible();
  },
};

/** Confirming runs `onConfirm` once and returns to the idle state. */
export const Confirmed = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /delete task/i }));
    await userEvent.click(canvas.getByRole('button', { name: 'Confirm' }));
    await expect(args.onConfirm).toHaveBeenCalledTimes(1);
  },
};

/** Cancelling never calls `onConfirm`. */
export const Cancelled = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /delete task/i }));
    await userEvent.click(canvas.getByRole('button', { name: 'Cancel' }));
    await expect(args.onConfirm).not.toHaveBeenCalled();
  },
};

export const AskingDark = {
  ...Asking,
  globals: { theme: 'dark' },
};
