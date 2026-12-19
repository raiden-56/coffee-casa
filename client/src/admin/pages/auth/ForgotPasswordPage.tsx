import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { CircleAlert, MailCheck } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { applyServerErrors, describeError } from '../../lib/errors';
import { Button, ButtonLink } from '../../ui/Button';
import { Field, Input } from '../../ui/Field';
import { Notice } from '../../ui/States';
import { AuthShell } from './AuthShell';

export function ForgotPasswordPage() {
  const { register, handleSubmit, setError, formState, getValues } = useForm<{ email: string }>({ defaultValues: { email: '' } });
  const m = useMutation({
    mutationFn: (v: { email: string }) => api<{ ok: true; message: string }>('/admin/auth/forgot-password', { method: 'POST', body: v }),
    onError: (e) => applyServerErrors(e, setError),
  });

  if (m.isSuccess) {
    return (
      <AuthShell title="Check your email" subtitle={<>If <strong className="font-semibold text-ink">{getValues('email')}</strong> belongs to an admin account, we’ve sent a link to choose a new password.</>}>
        <Notice icon={MailCheck}>The link works for 1 hour and can be used once. If nothing arrives within a few minutes, check your spam folder or ask a Super Admin to reset your password from the Users page.</Notice>
        <ButtonLink to="/admin/login" variant="primary" className="mt-6 h-11 w-full sm:h-10">
          Back to sign in
        </ButtonLink>
      </AuthShell>
    );
  }

  const err = m.error && !(m.error instanceof ApiError && m.error.fields) ? describeError(m.error) : null;
  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter the email you use to sign in and we’ll email you a reset link."
      footer={
        <Link to="/admin/login" className="font-semibold text-caramel-deep hover:underline">
          ← Back to sign in
        </Link>
      }
    >
      <form className="grid gap-4" onSubmit={handleSubmit((v) => m.mutate(v))} noValidate>
        {err && (
          <Notice tone="danger" icon={CircleAlert}>
            {err}
          </Notice>
        )}
        <Field label="Email" error={formState.errors.email?.message}>
          {(p) => <Input type="email" autoComplete="username" inputMode="email" autoFocus {...p} {...register('email', { required: 'Enter your email', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' } })} />}
        </Field>
        <Button type="submit" variant="primary" className="mt-2 h-11 w-full sm:h-10" loading={m.isPending}>
          Send reset link
        </Button>
      </form>
    </AuthShell>
  );
}
