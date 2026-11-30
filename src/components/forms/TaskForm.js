'use client';
// Task form with React Hook Form (form 3 of 3 with RHF) + AI-assisted priority suggestion.
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { api } from '@/lib/api-client';
import { Button, Field } from '@/components/ui';

export default function TaskForm({ initial, users = [], onSubmit, submitting, serverErrors }) {
  const [suggestion, setSuggestion] = useState(null);
  const [suggesting, setSuggesting] = useState(false);
  const [suggestError, setSuggestError] = useState('');
  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm({
    defaultValues: {
      title: initial?.title ?? '',
      description: initial?.description ?? '',
      status: initial?.status ?? 'todo',
      priority: initial?.priority ?? 'medium',
      assignee_id: initial?.assignee_id ? String(initial.assignee_id) : '',
      due_date: initial?.due_date ? String(initial.due_date).slice(0, 10) : '',
    },
  });
  const err = (name) => errors[name]?.message || serverErrors?.[name];

  async function suggest() {
    setSuggestError('');
    setSuggesting(true);
    try {
      const { title, description, due_date } = getValues();
      setSuggestion(await api('/api/ai/suggest', { method: 'POST', body: { title, description, due_date } }));
    } catch (error) {
      setSuggestError(error.details?.title || error.message);
    } finally {
      setSuggesting(false);
    }
  }

  function submit(values) {
    onSubmit({ ...values, assignee_id: values.assignee_id ? Number(values.assignee_id) : null, due_date: values.due_date || null });
  }

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
      <Field label="Title" error={err('title')}>
        {(p) => (
          <input
            {...p}
            autoFocus
            {...register('title', {
              required: 'Title is required',
              minLength: { value: 3, message: 'At least 3 characters' },
              maxLength: { value: 120, message: 'At most 120 characters' },
            })}
          />
        )}
      </Field>
      <Field label="Description" error={err('description')}>
        {(p) => <textarea {...p} rows={3} {...register('description', { maxLength: { value: 2000, message: 'At most 2000 characters' } })} />}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Status" error={err('status')}>
          {(p) => (
            <select {...p} {...register('status')}>
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
            </select>
          )}
        </Field>
        <Field label="Priority" error={err('priority')}>
          {(p) => (
            <select {...p} {...register('priority')}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          )}
        </Field>
        <Field label="Assignee" error={err('assignee_id')}>
          {(p) => (
            <select {...p} {...register('assignee_id')}>
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Due date" error={err('due_date')}>
          {(p) => <input {...p} type="date" {...register('due_date')} />}
        </Field>
      </div>

      <div className="rounded-lg border border-dashed border-brand-500 p-3 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-medium">Assistant: suggest a priority</p>
          <Button type="button" variant="secondary" onClick={suggest} loading={suggesting}>
            Suggest
          </Button>
        </div>
        {suggestError && <p role="alert" className="mt-2 text-danger-600 dark:text-red-400">{suggestError}</p>}
        {suggestion && (
          <div aria-live="polite" className="mt-2">
            <p>
              Suggested priority: <strong>{suggestion.priority}</strong>{' '}
              <button type="button" className="ml-2 underline" onClick={() => setValue('priority', suggestion.priority)}>
                Apply
              </button>
            </p>
            <ul className="mt-1 list-disc pl-5 text-slate-700 dark:text-slate-300">
              {suggestion.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Rule-based prototype ({suggestion.engine}); it is only a suggestion and may be wrong.
            </p>
          </div>
        )}
      </div>

      <Button type="submit" loading={submitting} className="w-full sm:w-auto">
        Save task
      </Button>
    </form>
  );
}
