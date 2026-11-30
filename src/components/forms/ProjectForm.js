'use client';
// Project form with React Hook Form (form 2 of 3 with RHF).
import { useForm } from 'react-hook-form';
import { Button, Field } from '@/components/ui';

export default function ProjectForm({ initial, onSubmit, submitting, serverErrors }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: initial?.name ?? '',
      description: initial?.description ?? '',
      status: initial?.status ?? 'planned',
      due_date: initial?.due_date ? String(initial.due_date).slice(0, 10) : '',
    },
  });

  const err = (name) => errors[name]?.message || serverErrors?.[name];

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Field label="Name" error={err('name')}>
        {(p) => (
          <input
            {...p}
            autoFocus
            {...register('name', {
              required: 'Name is required',
              minLength: { value: 3, message: 'At least 3 characters' },
              maxLength: { value: 100, message: 'At most 100 characters' },
            })}
          />
        )}
      </Field>
      <Field label="Description" error={err('description')} hint="Optional, up to 1000 characters.">
        {(p) => <textarea {...p} rows={3} {...register('description', { maxLength: { value: 1000, message: 'At most 1000 characters' } })} />}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Status" error={err('status')}>
          {(p) => (
            <select {...p} {...register('status')}>
              <option value="planned">Planned</option>
              <option value="active">Active</option>
              <option value="on_hold">On hold</option>
              <option value="completed">Completed</option>
            </select>
          )}
        </Field>
        <Field label="Due date" error={err('due_date')}>
          {(p) => <input {...p} type="date" {...register('due_date')} />}
        </Field>
      </div>
      <Button type="submit" loading={submitting} className="w-full sm:w-auto">
        Save project
      </Button>
    </form>
  );
}
