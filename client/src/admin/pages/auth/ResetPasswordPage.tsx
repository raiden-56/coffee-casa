import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { applyServerErrors, describeError } from '../../lib/errors';
import { passwordRules } from '../../layout/ChangePasswordDialog';
import { Button, ButtonLink } from '../../ui/Button';
import { Field, Input } from '../../ui/Field';
import { Notice } from '../../ui/States';
import { AuthShell } from './AuthShell';

type Values = { password: string; confirm: string };

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const { register, handleSubmit, setError, formState, getValues } = useForm<Values>({ defaultValues: { password: '', confirm: '' } });
  const m = useMutation({
    mutationFn: (v: Values) => api('/admin/auth/reset-password', { method: 'POST', body: { token, password: v.password } }),
    onError: (e) => applyServerErrors(e, setError),
  });

  if (token.length < 20) {
    return (
      <AuthShell title="Reset link missing" subtitle="This page needs the link from your password reset email.">
        <Notice tone="warning" icon={CircleAlert}>
          Open the link exactly as it appears in the email, or request a new one.
        </Notice>
        <ButtonLink to="/admin/forgot-password" variant="primary" className="mt-6 h-11 w-full sm:h-10">
          Request a new link
        </ButtonLink>
      </AuthShell>
    );
  }

  if (m.isSuccess) {
    return (
      <AuthShell title="Password updated" subtitle="You can now sign in with your new password. Any other sessions were signed out.">
        <Notice icon={CircleCheck}>For security, every device that was signed in to this account has been signed out.</Notice>
        <ButtonLink to="/admin/login" variant="primary" className="mt-6 h-11 w-full sm:h-10">
          Sign in
        </ButtonLink>
      </AuthShell>
    );
  }

  const fields = m.error instanceof ApiError ? m.error.fields : undefined;
  const err = m.error && !fields?.password ? describeError(m.error) : null;
  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Use at least 10 characters, including a letter and a number."
      footer={
        <Link to="/admin/login" className="font-semibold text-caramel-deep hover:underline">
          ← Back to sign in
        </Link>
      }
    >
      <form className="grid gap-4" onSubmit={handleSubmit((v) => m.mutate(v))} noValidate>
        {err && (
          <Notice tone="danger" icon={CircleAlert} action={<Link to="/admin/forgot-password" className="text-xs font-semibold underline">New link</Link>}>
            {err}
          </Notice>
        )}
        <Field label="New password" error={formState.errors.password?.message}>
          {(p) => <Input type="password" autoComplete="new-password" autoFocus {...p} {...register('password', passwordRules)} />}
        </Field>
        <Field label="Confirm new password" error={formState.errors.confirm?.message}>
          {(p) => <Input type="password" autoComplete="new-password" {...p} {...register('confirm', { validate: (v) => v === getValues('password') || 'Passwords do not match' })} />}
        </Field>
        <Button type="submit" variant="primary" className="mt-2 h-11 w-full sm:h-10" loading={m.isPending}>
          Update password
        </Button>
      </form>
    </AuthShell>
  );
}
