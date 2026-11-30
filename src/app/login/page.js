'use client';
// Login form built with React Hook Form (form 1 of 3 with RHF).
import { useForm } from 'react-hook-form';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api-client';
import { Button, Card, Field } from '@/components/ui';
import ThemeToggle from '@/components/ThemeToggle';

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { email: '', password: '' } });

  async function onSubmit(values) {
    setServerError('');
    try {
      await api('/api/auth/login', { method: 'POST', body: values });
      router.push('/dashboard');
      router.refresh();
    } catch (error) {
      setServerError(error.message);
    }
  }

  return (
    <Card className="w-full max-w-sm">
      <h1 className="text-2xl font-bold">Sign in to TaskFlow</h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Project management for small teams.</p>
      {params.get('expired') && (
        <p role="status" className="mt-3 rounded bg-amber-100 p-2 text-sm text-amber-900">
          Your session expired. Please sign in again.
        </p>
      )}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-4">
        <Field label="E-mail" error={errors.email?.message}>
          {(p) => (
            <input
              {...p}
              type="email"
              autoComplete="username"
              {...register('email', {
                required: 'E-mail is required',
                pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, message: 'Enter a valid e-mail' },
              })}
            />
          )}
        </Field>
        <Field label="Password" error={errors.password?.message}>
          {(p) => (
            <input
              {...p}
              type="password"
              autoComplete="current-password"
              {...register('password', { required: 'Password is required' })}
            />
          )}
        </Field>
        {serverError && (
          <p role="alert" className="text-sm font-medium text-danger-600 dark:text-red-400">
            {serverError}
          </p>
        )}
        <Button type="submit" loading={isSubmitting} className="w-full">
          Sign in
        </Button>
      </form>
      <p className="mt-4 text-center text-xs text-slate-600 dark:text-slate-400">
        Public pages: <Link className="underline" href="/reports">Reports (ISR)</Link> ·{' '}
        <Link className="underline" href="/about">About (SSG)</Link>
      </p>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <main id="main" className="flex min-h-screen flex-col items-center justify-center gap-4 p-4">
      <div className="fixed top-2 right-2">
        <ThemeToggle />
      </div>
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
