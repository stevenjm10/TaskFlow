import { Field } from './index';

/**
 * Label + control + hint/error. `children` is a render function that receives the
 * id, the class and the aria attributes, so it works with input, select and textarea.
 */
const meta = {
  title: 'Design system/Form fields/Field',
  component: Field,
  args: {
    label: 'Project name',
    hint: '',
    error: '',
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  render: (args) => <Field {...args}>{(props) => <input {...props} placeholder="University website redesign" />}</Field>,
};
export default meta;

export const Default = {};

export const WithHint = { args: { hint: 'Between 3 and 120 characters.' } };

/** `aria-invalid` and the `role="alert"` message are set when there is an error. */
export const WithError = { args: { error: 'Name is required' } };

export const Disabled = {
  render: (args) => <Field {...args}>{(props) => <input {...props} defaultValue="Library inventory system" disabled />}</Field>,
};

export const Select = {
  args: { label: 'Status' },
  render: (args) => (
    <Field {...args}>
      {(props) => (
        <select {...props} defaultValue="active">
          <option value="planned">Planned</option>
          <option value="active">Active</option>
          <option value="on_hold">On hold</option>
          <option value="completed">Completed</option>
        </select>
      )}
    </Field>
  ),
};

export const Textarea = {
  args: { label: 'Description', hint: 'Optional. Up to 2000 characters.' },
  render: (args) => <Field {...args}>{(props) => <textarea {...props} rows={4} />}</Field>,
};

/** Every state together, as in the task form. */
export const AllStates = {
  render: () => (
    <div className="grid gap-4">
      <Field label="Title">{(props) => <input {...props} defaultValue="Deploy staging server" />}</Field>
      <Field label="Due date" hint="Format YYYY-MM-DD.">
        {(props) => <input {...props} type="date" />}
      </Field>
      <Field label="Priority" error="Choose low, medium or high">
        {(props) => (
          <select {...props} defaultValue="">
            <option value="">Select…</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        )}
      </Field>
      <Field label="Project">{(props) => <input {...props} defaultValue="Network monitoring dashboard" disabled />}</Field>
    </div>
  ),
};

export const AllStatesDark = {
  ...AllStates,
  globals: { theme: 'dark' },
};
