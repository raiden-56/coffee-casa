import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { applyServerErrors, describeError } from '../lib/errors';
import { Dialog } from '../ui/Overlay';
import { Button } from '../ui/Button';
import { Field, Input } from '../ui/Field';
import { useToast } from '../ui/Toast';

type Values = { currentPassword: string; newPassword: string; confirm: string };

export const passwordRules = {
  required: 'Enter a new password',
  minLength: { value: 10, message: 'Use at least 10 characters' },
  maxLength: { value: 128, message: 'Use 128 characters or fewer' },
  validate: (v: string) => (/[A-Za-z]/.test(v) && /\d/.test(v)) || 'Include at least one letter and one number',
};

export function ChangePasswordDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const { register, handleSubmit, setError, reset, getValues, formState } = useForm<Values>({ defaultValues: { currentPassword: '', newPassword: '', confirm: '' } });
  const m = useMutation({
    mutationFn: (v: Values) => api('/admin/auth/change-password', { method: 'POST', body: { currentPassword: v.currentPassword, newPassword: v.newPassword } }),
    onSuccess: () => {
      toast.success('Password changed', 'Other devices signed in to your account have been signed out.');
      reset();
      onClose();
    },
    onError: (e) => {
      // A wrong current password comes back as 401 from this endpoint; keep the session and show it inline.
      if (e instanceof ApiError && e.status === 401) return setError('currentPassword', { message: e.message });
      if (e instanceof ApiError && e.fields) applyServerErrors(e, setError);
      else toast.error('Could not change password', describeError(e));
    },
  });
  const close = () => {
    if (m.isPending) return;
    reset();
    onClose();
  };
  const e = formState.errors;
  return (
    <Dialog
      open={open}
      onClose={close}
      title="Change password"
      description="Use at least 10 characters with a letter and a number."
      size="sm"
      footer={
        <>
          <Button onClick={close} disabled={m.isPending}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="change-password-form" loading={m.isPending}>
            Update password
          </Button>
        </>
      }
    >
      <form id="change-password-form" className="grid gap-4" onSubmit={handleSubmit((v) => m.mutate(v))} noValidate>
        <Field label="Current password" error={e.currentPassword?.message}>
          {(p) => <Input type="password" autoComplete="current-password" {...p} {...register('currentPassword', { required: 'Enter your current password' })} />}
        </Field>
        <Field label="New password" error={e.newPassword?.message}>
          {(p) => <Input type="password" autoComplete="new-password" {...p} {...register('newPassword', passwordRules)} />}
        </Field>
        <Field label="Confirm new password" error={e.confirm?.message}>
          {(p) => <Input type="password" autoComplete="new-password" {...p} {...register('confirm', { validate: (v) => v === getValues('newPassword') || 'Passwords do not match' })} />}
        </Field>
      </form>
    </Dialog>
  );
}
