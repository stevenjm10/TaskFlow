import { useState } from 'react';
import { fn } from 'storybook/test';
import { Button, Field, Modal } from './index';

/** Dialog with `aria-modal`. Bottom sheet on mobile, centred box from `sm`. Escape closes it. */
const meta = {
  title: 'Design system/Layout/Modal',
  component: Modal,
  parameters: { layout: 'fullscreen' },
  args: {
    title: 'New task',
    open: true,
    onClose: fn(),
    children: <p className="text-sm">Fill in the task details.</p>,
  },
};
export default meta;

export const Open = {};

/** With `open = false` nothing is rendered. */
export const Closed = { args: { open: false } };

/** Modal with the task form, as in the projects screen. */
export const WithForm = {
  args: {
    children: (
      <form className="grid gap-4" onSubmit={(e) => e.preventDefault()}>
        <Field label="Title" error="Title is required">
          {(props) => <input {...props} />}
        </Field>
        <Field label="Priority">
          {(props) => (
            <select {...props} defaultValue="medium">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          )}
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" type="button">
            Cancel
          </Button>
          <Button type="submit">Create task</Button>
        </div>
      </form>
    ),
  },
};

export const Mobile = {
  ...WithForm,
  globals: { viewport: { value: 'mobile1', isRotated: false } },
};

/** Open and close with a button, like in the application. */
export const Interactive = {
  args: { open: false },
  render: function InteractiveModal(args) {
    const [open, setOpen] = useState(false);
    return (
      <div className="p-6">
        <Button onClick={() => setOpen(true)}>Open dialog</Button>
        <Modal
          {...args}
          open={open}
          onClose={() => {
            setOpen(false);
            args.onClose();
          }}
        />
      </div>
    );
  },
};

export const WithFormDark = {
  ...WithForm,
  globals: { theme: 'dark' },
};
