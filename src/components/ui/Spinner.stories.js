import { Spinner } from './index';

/** Loading indicator with `role="status"` and an accessible label. */
const meta = {
  title: 'Design system/Feedback/Spinner',
  component: Spinner,
  args: { small: false, label: 'Loading' },
};
export default meta;

export const Large = {};

/** Size used inside buttons. */
export const Small = { args: { small: true } };

export const CustomLabel = { args: { label: 'Loading projects' } };

export const Dark = { globals: { theme: 'dark' } };
