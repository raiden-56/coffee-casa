import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { applyServerErrors, describeError } from '../../lib/errors';
import { keys } from '../../lib/queries';
import type { AdminCategory } from '../../lib/types';
import { Button } from '../../ui/Button';
import { Field, Input, Textarea } from '../../ui/Field';
import { ImageUpload } from '../../ui/ImageUpload';
import { Dialog } from '../../ui/Overlay';
import { Switch } from '../../ui/Switch';
import { useToast } from '../../ui/Toast';

type Values = { name: string; description: string; imageUrl: string; active: boolean };
const toValues = (c: AdminCategory | null): Values => ({ name: c?.name ?? '', description: c?.description ?? '', imageUrl: c?.imageUrl ?? '', active: c?.active ?? true });

export function CategoryDialog({ open, onClose, category }: { open: boolean; onClose: () => void; category: AdminCategory | null }) {
  const qc = useQueryClient();
  const toast = useToast();
  const { register, control, handleSubmit, reset, setError, watch, formState } = useForm<Values>({ defaultValues: toValues(category) });
  useEffect(() => {
    if (open) reset(toValues(category));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, category?.id]);

  const m = useMutation({
    mutationFn: (v: Values) => {
      const body = { name: v.name.trim(), description: v.description.trim() || null, imageUrl: v.imageUrl || null, active: v.active };
      return category ? api<AdminCategory>(`/admin/categories/${category.id}`, { method: 'PATCH', body }) : api<AdminCategory>('/admin/categories', { method: 'POST', body });
    },
    onSuccess: (c) => {
      toast.success(category ? 'Category updated' : 'Category created', c.name);
      void qc.invalidateQueries({ queryKey: keys.categories });
      void qc.invalidateQueries({ queryKey: keys.menu });
      void qc.invalidateQueries({ queryKey: keys.dashboard });
      onClose();
    },
    onError: (e) => {
      if (e instanceof ApiError && e.fields) applyServerErrors(e, setError);
      else toast.error('Could not save category', describeError(e));
    },
  });

  const e = formState.errors;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      dismissable={!m.isPending}
      title={category ? 'Edit category' : 'New category'}
      size="md"
      footer={
        <>
          <Button onClick={onClose} disabled={m.isPending}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="category-form" loading={m.isPending}>
            {category ? 'Save changes' : 'Create category'}
          </Button>
        </>
      }
    >
      <form id="category-form" className="grid gap-4" onSubmit={handleSubmit((v) => m.mutate(v))} noValidate>
        <Field label="Name" required error={e.name?.message} counter={{ value: watch('name').length, max: 60 }}>
          {(p) => <Input data-autofocus {...p} {...register('name', { required: 'Name is required', maxLength: { value: 60, message: 'Use 60 characters or fewer' } })} />}
        </Field>
        <Field label="Description" hint="Optional. Shown under the category heading on the menu." error={e.description?.message} counter={{ value: watch('description').length, max: 300 }}>
          {(p) => <Textarea rows={2} {...p} {...register('description', { maxLength: { value: 300, message: 'Use 300 characters or fewer' } })} />}
        </Field>
        <Controller control={control} name="imageUrl" render={({ field }) => <ImageUpload label="Cover image" aspect="wide" value={field.value} onChange={field.onChange} error={e.imageUrl?.message} />} />
        <Controller control={control} name="active" render={({ field }) => <Switch label="Visible on the website" description="Hidden categories and their items don’t appear on the public menu." checked={field.value} onChange={field.onChange} />} />
      </form>
    </Dialog>
  );
}
