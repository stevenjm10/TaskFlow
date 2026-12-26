import { fn } from 'storybook/test';
import { ErrorMessage } from './index';

/** Error box with `role="alert"`. Renders nothing when there is no error. */
const meta = {
  title: 'Design system/Feedback/ErrorMessage',
  component: ErrorMessage,
  args: {
    error: new Error('Could not load the projects. Check your connection.'),
  },
};
export default meta;

export const Default = {};

/** With `onRetry`, a "Try again" button is shown. */
export const WithRetry = { args: { onRetry: fn() } };

/** An error without a message shows the generic text. */
export const GenericMessage = { args: { error: {} } };

/** With `error = null` nothing is rendered (empty state of the component). */
export const NoError = { args: { error: null } };

export const WithRetryDark = {
  ...WithRetry,
  globals: { theme: 'dark' },
};
