import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CircleAlert, Eye, EyeOff } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { ME_KEY, useMe } from '../../lib/auth';
import { applyServerErrors, describeError } from '../../lib/errors';
import type { Me } from '../../lib/types';
import { Button } from '../../ui/Button';
import { Field, Input } from '../../ui/Field';
import { Notice } from '../../ui/States';
import { AuthShell } from './AuthShell';

type Values = { email: string; password: string };

const safeNext = (n: string | null) => (n && n.startsWith('/admin') && !n.startsWith('/admin/login') ? n : '/admin/dashboard');

export function LoginPage() {
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: me, isPending } = useMe();
  const [show, setShow] = useState(false);
  const { register, handleSubmit, setError, formState } = useForm<Values>({ defaultValues: { email: '', password: '' } });

  const m = useMutation({
    mutationFn: (v: Values) => api<Me>('/admin/auth/login', { method: 'POST', body: v }),
    onSuccess: (user) => {
      qc.setQueryData(ME_KEY, user);
      navigate(next, { replace: true });
    },
    onError: (e) => applyServerErrors(e, setError),
  });

  if (!isPending && me) return <Navigate to={next} replace />;

  const err = m.error;
  const formError = err && !(err instanceof ApiError && err.fields) ? describeLoginError(err) : null;

  return (
    <AuthShell
      title="Sign in"
      subtitle="Welcome back. Sign in to manage Coffee Casa."
      footer={
        <a href="/" className="font-semibold text-caramel-deep hover:underline">
          ← Back to the website
        </a>
      }
    >
      <form className="grid gap-4" onSubmit={handleSubmit((v) => m.mutate(v))} noValidate>
        {formError && (
          <Notice tone="danger" icon={CircleAlert}>
            {formError}
          </Notice>
        )}
        <Field label="Email" error={formState.errors.email?.message}>
          {(p) => <Input type="email" autoComplete="username" inputMode="email" autoFocus {...p} {...register('email', { required: 'Enter your email', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' } })} />}
        </Field>
        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <label htmlFor="login-password" className="text-[0.8125rem] font-semibold text-ink">
              Password
            </label>
            <Link to="/admin/forgot-password" className="text-[0.8125rem] font-semibold text-caramel-deep hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="login-password"
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              className="pr-10"
              aria-invalid={formState.errors.password ? true : undefined}
              aria-describedby={formState.errors.password ? 'login-password-err' : undefined}
              {...register('password', { required: 'Enter your password' })}
            />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute top-1/2 right-1 grid size-8 -translate-y-1/2 place-items-center rounded text-ink-soft hover:text-ink" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {formState.errors.password && (
            <p id="login-password-err" role="alert" className="mt-1.5 text-xs font-medium text-nonveg">
              {formState.errors.password.message}
            </p>
          )}
        </div>
        <Button type="submit" variant="primary" className="mt-2 h-11 w-full sm:h-10" loading={m.isPending}>
          Sign in
        </Button>
      </form>
    </AuthShell>
  );
}

function describeLoginError(e: unknown) {
  // Login failures are 401/403 with a specific server message (wrong credentials, deactivated, rate limited).
  if (e instanceof ApiError && (e.status === 401 || e.status === 403 || e.status === 429)) return e.message;
  return describeError(e);
}
