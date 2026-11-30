'use client';
// User management. The "new user" form is built with Formik so it can be
// compared with the React Hook Form forms used in the rest of the application.
import { Formik, Form, Field as FormikField, ErrorMessage as FormikError } from 'formik';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { useApiMutation } from '@/lib/queries';
import { Badge, Button, Card, ConfirmButton, ErrorMessage, PageHeader, Pagination, Spinner } from '@/components/ui';

const inputClass =
  'mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800';

function validate(values) {
  const errors = {};
  if (!values.name.trim()) errors.name = 'Name is required';
  else if (values.name.trim().length < 3) errors.name = 'At least 3 characters';
  if (!values.email) errors.email = 'E-mail is required';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email)) errors.email = 'Enter a valid e-mail';
  if (!values.password) errors.password = 'Password is required';
  else if (values.password.length < 10) errors.password = 'At least 10 characters';
  else if (!/[a-z]/.test(values.password) || !/[A-Z]/.test(values.password) || !/\d/.test(values.password)) {
    errors.password = 'Use upper case, lower case and a number';
  }
  return errors;
}

function FormikInput({ name, label, type = 'text', autoComplete }) {
  return (
    <div>
      <label htmlFor={`user-${name}`} className="block text-sm font-medium">{label}</label>
      <FormikField name={name}>
        {({ field, meta }) => (
          <input
            id={`user-${name}`}
            type={type}
            autoComplete={autoComplete}
            className={inputClass}
            aria-invalid={meta.touched && meta.error ? true : undefined}
            aria-describedby={`user-${name}-error`}
            {...field}
          />
        )}
      </FormikField>
      <FormikError name={name}>
        {(msg) => <p id={`user-${name}-error`} role="alert" className="mt-1 text-xs font-medium text-danger-600 dark:text-red-400">{msg}</p>}
      </FormikError>
    </div>
  );
}

export default function UsersManager({ currentUserId }) {
  const [page, setPage] = useState(1);
  const users = useQuery({ queryKey: ['users', 'admin', page], queryFn: () => api(`/api/users?page=${page}&pageSize=8`) });
  const create = useApiMutation({ method: 'POST', url: '/api/users', invalidate: [['users']], success: 'User created' });
  const update = useApiMutation({ method: 'PUT', url: (v) => `/api/users/${v.id}`, invalidate: [['users']], success: 'Role updated' });
  const remove = useApiMutation({ method: 'DELETE', url: (v) => `/api/users/${v.id}`, invalidate: [['users']], success: 'User deleted' });

  return (
    <>
      <PageHeader title="Users" description="Administrators manage accounts and roles." />
      <div className="grid gap-4 lg:grid-cols-[1fr_22rem]">
        <Card>
          <h2 className="mb-3 font-semibold">Accounts</h2>
          {users.isPending ? (
            <div className="flex justify-center py-8"><Spinner label="Loading users" /></div>
          ) : users.isError ? (
            <ErrorMessage error={users.error} onRetry={() => users.refetch()} />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">Registered users</caption>
                  <thead className="border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th scope="col" className="py-2 pr-2">Name</th>
                      <th scope="col" className="py-2 pr-2">E-mail</th>
                      <th scope="col" className="py-2 pr-2">Role</th>
                      <th scope="col" className="py-2"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.data.items.map((u) => (
                      <tr key={u.id} className="border-b border-slate-100 dark:border-slate-800">
                        <td className="py-2 pr-2">{u.name}</td>
                        <td className="py-2 pr-2 break-all">{u.email}</td>
                        <td className="py-2 pr-2">
                          {u.id === currentUserId ? (
                            <Badge value={u.role} />
                          ) : (
                            <label>
                              <span className="sr-only">Role of {u.name}</span>
                              <select
                                value={u.role}
                                onChange={(e) => update.mutate({ id: u.id, body: { role: e.target.value } })}
                                className="rounded border border-slate-300 bg-white px-2 py-1 dark:border-slate-600 dark:bg-slate-800"
                              >
                                <option value="member">member</option>
                                <option value="admin">admin</option>
                              </select>
                            </label>
                          )}
                        </td>
                        <td className="py-2 text-right">
                          {u.id !== currentUserId && <ConfirmButton label={`Delete ${u.name}`} onConfirm={() => remove.mutate({ id: u.id })} />}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={page} pageSize={users.data.pageSize} total={users.data.total} onChange={setPage} />
            </>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 font-semibold">New user (Formik)</h2>
          <Formik
            initialValues={{ name: '', email: '', password: '', role: 'member' }}
            validate={validate}
            onSubmit={(values, { resetForm, setErrors, setSubmitting }) => {
              create.mutate(
                { body: values },
                {
                  onSuccess: () => resetForm(),
                  onError: (error) => error.details && setErrors(error.details),
                  onSettled: () => setSubmitting(false),
                },
              );
            }}
          >
            {({ isSubmitting }) => (
              <Form noValidate className="space-y-4">
                <FormikInput name="name" label="Full name" autoComplete="name" />
                <FormikInput name="email" label="E-mail" type="email" autoComplete="email" />
                <FormikInput name="password" label="Initial password" type="password" autoComplete="new-password" />
                <div>
                  <label htmlFor="user-role" className="block text-sm font-medium">Role</label>
                  <FormikField as="select" id="user-role" name="role" className={inputClass}>
                    <option value="member">Member</option>
                    <option value="admin">Administrator</option>
                  </FormikField>
                </div>
                <Button type="submit" loading={isSubmitting} className="w-full">Create user</Button>
              </Form>
            )}
          </Formik>
        </Card>
      </div>
    </>
  );
}
