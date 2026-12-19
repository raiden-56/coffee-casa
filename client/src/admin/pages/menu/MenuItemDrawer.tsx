import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CircleAlert } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { DIETARY_LABEL } from '@/lib/format';
import { applyServerErrors, describeError } from '../../lib/errors';
import { keys } from '../../lib/queries';
import type { AdminCategory, AdminMenuItem, Dietary } from '../../lib/types';
import { DietaryMark } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Field, Input, Select, Textarea } from '../../ui/Field';
import { ImageUpload } from '../../ui/ImageUpload';
import { Drawer } from '../../ui/Overlay';
import { Notice } from '../../ui/States';
import { Switch } from '../../ui/Switch';
import { Segmented } from '../../ui/Tabs';
import { TagInput } from '../../ui/TagInput';
import { useToast } from '../../ui/Toast';

type Values = {
  name: string;
  categoryId: string;
  price: string;
  description: string;
  dietary: Dietary;
  tags: string[];
  available: boolean;
  featured: boolean;
  isNew: boolean;
  imageUrl: string;
};

const toValues = (item: AdminMenuItem | null, categoryId: string): Values => ({
  name: item?.name ?? '',
  categoryId: item?.categoryId ?? categoryId,
  price: item?.price === null || item?.price === undefined ? '' : String(item.price),
  description: item?.description ?? '',
  dietary: item?.dietary ?? 'VEG',
  tags: item?.tags ?? [],
  available: item?.available ?? true,
  featured: item?.featured ?? false,
  isNew: item?.isNew ?? false,
  imageUrl: item?.imageUrl ?? '',
});

const KNOWN = ['name', 'categoryId', 'price', 'description', 'dietary', 'tags', 'imageUrl', 'available', 'featured', 'isNew'];

type Props = { open: boolean; onClose: () => void; item: AdminMenuItem | null; categories: AdminCategory[]; defaultCategoryId?: string };

export function MenuItemDrawer({ open, onClose, item, categories, defaultCategoryId }: Props) {
  const qc = useQueryClient();
  const toast = useToast();
  const { register, control, handleSubmit, reset, setError, watch, formState } = useForm<Values>({ defaultValues: toValues(item, defaultCategoryId ?? '') });

  useEffect(() => {
    if (open) reset(toValues(item, defaultCategoryId || categories[0]?.id || ''));
  // Reset only when the drawer opens or switches item, not on background refetches.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item?.id]);

  const m = useMutation({
    mutationFn: (v: Values) => {
      const body = {
        name: v.name.trim(),
        categoryId: v.categoryId,
        price: v.price.trim() === '' ? null : Number(v.price),
        description: v.description.trim() || null,
        dietary: v.dietary,
        tags: v.tags,
        available: v.available,
        featured: v.featured,
        isNew: v.isNew,
        imageUrl: v.imageUrl || null,
      };
      return item ? api<AdminMenuItem>(`/admin/menu-items/${item.id}`, { method: 'PATCH', body }) : api<AdminMenuItem>('/admin/menu-items', { method: 'POST', body });
    },
    onSuccess: (saved) => {
      toast.success(item ? 'Menu item updated' : 'Menu item added', saved.name);
      void qc.invalidateQueries({ queryKey: keys.menu });
      void qc.invalidateQueries({ queryKey: keys.categories });
      void qc.invalidateQueries({ queryKey: keys.dashboard });
      onClose();
    },
    onError: (e) => {
      const unmapped = applyServerErrors(e, setError, KNOWN);
      if (!(e instanceof ApiError && e.fields) || unmapped.length) toast.error('Could not save item', unmapped.join(' · ') || describeError(e));
    },
  });

  const errors = formState.errors;
  const description = watch('description');
  const name = watch('name');

  return (
    <Drawer
      open={open}
      onClose={() => !m.isPending && onClose()}
      title={item ? 'Edit menu item' : 'New menu item'}
      description={item ? item.name : 'Add a dish or drink to the menu'}
      dismissable={!m.isPending}
      footer={
        <>
          <Button onClick={onClose} disabled={m.isPending}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="menu-item-form" loading={m.isPending}>
            {item ? 'Save changes' : 'Add item'}
          </Button>
        </>
      }
    >
      {!categories.length ? (
        <Notice tone="warning" icon={CircleAlert}>
          Create a category first, then add items to it.
        </Notice>
      ) : (
        <form id="menu-item-form" className="grid gap-5" onSubmit={handleSubmit((v) => m.mutate(v))} noValidate>
          <Field label="Name" required error={errors.name?.message} counter={{ value: name.length, max: 100 }}>
            {(p) => <Input data-autofocus {...p} {...register('name', { required: 'Name is required', maxLength: { value: 100, message: 'Use 100 characters or fewer' } })} />}
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" required error={errors.categoryId?.message}>
              {(p) => (
                <Select {...p} {...register('categoryId', { required: 'Choose a category' })}>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.active ? '' : ' (hidden)'}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="Price (₹)" hint="Whole rupees. Leave empty if the price isn’t listed." error={errors.price?.message}>
              {(p) => (
                <Input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={100000}
                  step={1}
                  placeholder="Not listed"
                  className="tabular-nums"
                  {...p}
                  {...register('price', {
                    validate: (v) => v.trim() === '' || (/^\d+$/.test(v.trim()) && Number(v) <= 100000) || 'Enter whole rupees between 0 and 1,00,000',
                  })}
                />
              )}
            </Field>
          </div>
          <Field label="Description" error={errors.description?.message} counter={{ value: description.length, max: 600 }}>
            {(p) => <Textarea rows={3} {...p} {...register('description', { maxLength: { value: 600, message: 'Use 600 characters or fewer' } })} />}
          </Field>
          <div>
            <p className="mb-1.5 text-[0.8125rem] font-semibold text-ink">Dietary</p>
            <Controller
              control={control}
              name="dietary"
              render={({ field }) => (
                <Segmented
                  label="Dietary"
                  value={field.value}
                  onChange={field.onChange}
                  className="w-full sm:w-auto"
                  items={(['VEG', 'NON_VEG', 'EGG'] as const).map((d) => ({ value: d, label: <DietaryMark dietary={d} withLabel /> }))}
                />
              )}
            />
            <span className="sr-only">Current: {DIETARY_LABEL[watch('dietary')]}</span>
          </div>
          <Field label="Tags" hint="Up to 10, e.g. “Bestseller”, “Spicy”. Press Enter after each." error={errors.tags?.message}>
            {(p) => <Controller control={control} name="tags" render={({ field }) => <TagInput id={p.id} describedBy={p['aria-describedby']} invalid={Boolean(p['aria-invalid'])} value={field.value} onChange={field.onChange} />} />}
          </Field>
          <Controller control={control} name="imageUrl" render={({ field }) => <ImageUpload label="Photo" value={field.value} onChange={(url) => field.onChange(url)} error={errors.imageUrl?.message} hint="Optional. Square or 4:3 photos look best on the menu." />} />
          <div className="grid gap-4 rounded-lg border border-latte bg-cream/35 p-4">
            <Controller control={control} name="available" render={({ field }) => <Switch label="Available" description="Unavailable items stay on the menu, marked as unavailable." checked={field.value} onChange={field.onChange} />} />
            <Controller control={control} name="featured" render={({ field }) => <Switch label="Featured" description="Highlighted as a signature item on the website." checked={field.value} onChange={field.onChange} />} />
            <Controller control={control} name="isNew" render={({ field }) => <Switch label="Mark as new" description="Shows a “New” label next to the item." checked={field.value} onChange={field.onChange} />} />
          </div>
        </form>
      )}
    </Drawer>
  );
}
