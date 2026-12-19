import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { ROLE_LABEL } from '../../lib/auth';
import { applyServerErrors, describeError } from '../../lib/errors';
import { keys } from '../../lib/queries';
import type { AdminUser, Role } from '../../lib/types';
import { passwordRules } from '../../layout/ChangePasswordDialog';
import { Button } from '../../ui/Button';
import { Field, Input, Select } from '../../ui/Field';
import { Dialog } from '../../ui/Overlay';
import { Notice } from '../../ui/States';
import { Switch } from '../../ui/Switch';
import { useToast } from '../../ui/Toast';

type Values = { name: string; email: string; role: Role; active: boolean; password: string };

export function UserDialog({ open, onClose, user, isSelf }: { open: boolean; onClose: () => void; user: AdminUser | null; isSelf: boolean }) {
  const qc = useQueryClient();
  const toast = useToast();
  const { register, control, handleSubmit, reset, setError, formState } = useForm<Values>();
  useEffect(() => {
    if (!open) return;
    reset({ name: user?.name ?? '', email: user?.email ?? '', role: user?.role ?? 'CONTENT_MANAGER', active: user?.active ?? true, password: '' });
    m.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user?.id]);

  const m = useMutation({
    mutationFn: (v: Values) => {
      if (!user) return api<AdminUser>('/admin/users', { method: 'POST', body: { name: v.name.trim(), email: v.email.trim(), role: v.role, password: v.password } });
      const body: Record<string, unknown> = { name: v.name.trim(), email: v.email.trim() };
      // The server refuses role/active changes on your own account, so only send them when they changed.
      if (v.role !== user.role) body.role = v.role;
      if (v.active !== user.active) body.active = v.active;
      return api<AdminUser>(`/admin/users/${user.id}`, { method: 'PATCH', body });
    },
    onSuccess: (u) => {
      toast.success(user ? 'User updated' : 'User created', u.email);
      void qc.invalidateQueries({ queryKey: keys.users });
      if (isSelf) void qc.invalidateQueries({ queryKey: ['admin', 'me'] });
      onClose();
    },
    onError: (e) => {
      if (e instanceof ApiError && e.fields) applyServerErrors(e, setError);
      else if (e instanceof ApiError && e.status === 409) setError('email', { message: 'An admin with this email already exists' });
    },
  });

  const e = formState.errors;
  const serverMsg = m.error && !(m.error instanceof ApiError && (m.error.fields || m.error.status === 409)) ? describeError(m.error) : null;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      dismissable={!m.isPending}
      title={user ? `Edit ${user.name}` : 'Add an admin user'}
      description={user ? user.email : 'They can sign in straight away with the password you set. Share it privately and ask them to change it.'}
      footer={
        <>
          <Button onClick={onClose} disabled={m.isPending}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="user-form" loading={m.isPending}>
            {user ? 'Save changes' : 'Create user'}
          </Button>
        </>
      }
    >
      <form id="user-form" className="grid gap-4" onSubmit={handleSubmit((v) => m.mutate(v))} noValidate>
        {serverMsg && <Notice tone="danger">{serverMsg}</Notice>}
        <Field label="Full name" required error={e.name?.message}>
          {(p) => <Input data-autofocus autoComplete="off" {...p} {...register('name', { required: 'Enter a name', minLength: { value: 2, message: 'Enter at least 2 characters' }, maxLength: { value: 80, message: 'Use 80 characters or fewer' } })} />}
        </Field>
        <Field label="Email" required error={e.email?.message}>
          {(p) => <Input type="email" autoComplete="off" {...p} {...register('email', { required: 'Enter an email', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' } })} />}
        </Field>
        <Field label="Role" error={e.role?.message} hint={isSelf ? 'You can’t change your own role.' : 'See the permissions table below for what each role can do.'}>
          {(p) => (
            <Select {...p} disabled={isSelf} {...register('role')}>
              {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {!user && (
          <Field label="Temporary password" required hint="At least 10 characters with a letter and a number." error={e.password?.message}>
            {(p) => <Input type="password" autoComplete="new-password" {...p} {...register('password', passwordRules)} />}
          </Field>
        )}
        {user && (
          <Controller
            control={control}
            name="active"
            render={({ field }) => (
              <Switch label="Active" description={isSelf ? 'You can’t deactivate your own account.' : 'Deactivated users are signed out and can’t sign in.'} checked={field.value} onChange={field.onChange} disabled={isSelf} />
            )}
          />
        )}
      </form>
    </Dialog>
  );
}

export function ResetPasswordDialog({ user, onClose }: { user: AdminUser | null; onClose: () => void }) {
  const toast = useToast();
  const { register, handleSubmit, reset, setError, getValues, formState } = useForm<{ password: string; confirm: string }>({ defaultValues: { password: '', confirm: '' } });
  useEffect(() => {
    if (user) reset({ password: '', confirm: '' });
  }, [user, reset]);
  const m = useMutation({
    mutationFn: (password: string) => api(`/admin/users/${user!.id}`, { method: 'PATCH', body: { password } }),
    onSuccess: () => {
      toast.success('Password reset', `${user?.name} has been signed out everywhere.`);
      onClose();
    },
    onError: (e) => {
      if (e instanceof ApiError && e.fields) applyServerErrors(e, setError);
      else toast.error('Could not reset password', describeError(e));
    },
  });
  return (
    <Dialog
      open={Boolean(user)}
      onClose={onClose}
      dismissable={!m.isPending}
      size="sm"
      title="Reset password"
      description={user ? `Set a new password for ${user.name}. They’ll be signed out of all devices.` : undefined}
      footer={
        <>
          <Button onClick={onClose} disabled={m.isPending}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="reset-user-password" loading={m.isPending}>
            Reset password
          </Button>
        </>
      }
    >
      <form id="reset-user-password" className="grid gap-4" onSubmit={handleSubmit((v) => m.mutate(v.password))} noValidate>
        <Field label="New password" error={formState.errors.password?.message}>
          {(p) => <Input type="password" autoComplete="new-password" data-autofocus {...p} {...register('password', passwordRules)} />}
        </Field>
        <Field label="Confirm password" error={formState.errors.confirm?.message}>
          {(p) => <Input type="password" autoComplete="new-password" {...p} {...register('confirm', { validate: (v) => v === getValues('password') || 'Passwords do not match' })} />}
        </Field>
      </form>
    </Dialog>
  );
}
