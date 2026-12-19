import { useEffect, useId } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { applyServerErrors, describeError } from '../../lib/errors';
import { keys } from '../../lib/queries';
import type { AdminGalleryImage } from '../../lib/types';
import { Button } from '../../ui/Button';
import { Field, Input } from '../../ui/Field';
import { ImageUpload } from '../../ui/ImageUpload';
import { Dialog } from '../../ui/Overlay';
import { Switch } from '../../ui/Switch';
import { useToast } from '../../ui/Toast';

type Values = { url: string; width: number | null; height: number | null; title: string; alt: string; category: string; published: boolean };
const toValues = (img: AdminGalleryImage | null, category: string): Values => ({
  url: img?.url ?? '',
  width: img?.width ?? null,
  height: img?.height ?? null,
  title: img?.title ?? '',
  alt: img?.alt ?? '',
  category: img?.category ?? category,
  published: img?.published ?? true,
});

export function GalleryDialog({ open, onClose, image, categories, defaultCategory }: { open: boolean; onClose: () => void; image: AdminGalleryImage | null; categories: string[]; defaultCategory: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const listId = useId();
  const { register, control, handleSubmit, reset, setError, setValue, watch, formState, clearErrors } = useForm<Values>({ defaultValues: toValues(image, defaultCategory) });
  useEffect(() => {
    if (open) reset(toValues(image, defaultCategory));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, image?.id]);

  const m = useMutation({
    mutationFn: (v: Values) => {
      // Reuse an existing category's spelling so "Coffee" and "coffee" don't become two filters.
      const typed = v.category.trim();
      const matches = categories.filter((c) => c.toLowerCase() === typed.toLowerCase());
      const category = matches.find((c) => c !== image?.category) ?? matches[0] ?? typed;
      const body = { url: v.url, width: v.width, height: v.height, title: v.title.trim(), alt: v.alt.trim(), category, published: v.published };
      return image ? api<AdminGalleryImage>(`/admin/gallery/${image.id}`, { method: 'PATCH', body }) : api<AdminGalleryImage>('/admin/gallery', { method: 'POST', body });
    },
    onSuccess: (img) => {
      toast.success(image ? 'Image updated' : 'Image added to gallery', img.title);
      void qc.invalidateQueries({ queryKey: keys.gallery });
      void qc.invalidateQueries({ queryKey: keys.dashboard });
      onClose();
    },
    onError: (e) => {
      if (e instanceof ApiError && e.fields) applyServerErrors(e, setError);
      else toast.error('Could not save image', describeError(e));
    },
  });

  const e = formState.errors;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      dismissable={!m.isPending}
      size="lg"
      title={image ? 'Edit image' : 'Add to gallery'}
      footer={
        <>
          <Button onClick={onClose} disabled={m.isPending}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="gallery-form" loading={m.isPending}>
            {image ? 'Save changes' : 'Add image'}
          </Button>
        </>
      }
    >
      <form id="gallery-form" className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" onSubmit={handleSubmit((v) => (v.url ? m.mutate(v) : setError('url', { message: 'Upload an image first' })))} noValidate>
        <Controller
          control={control}
          name="url"
          render={({ field }) => (
            <ImageUpload
              label="Image"
              aspect="square"
              value={field.value}
              error={e.url?.message}
              onChange={(url, meta) => {
                field.onChange(url);
                clearErrors('url');
                setValue('width', meta?.width ?? null);
                setValue('height', meta?.height ?? null);
              }}
              hint="Large photos are resized to 2000px and converted to WebP."
            />
          )}
        />
        <div className="grid content-start gap-4">
          <Field label="Title" required error={e.title?.message} counter={{ value: watch('title').length, max: 100 }}>
            {(p) => <Input {...p} {...register('title', { required: 'Title is required', maxLength: { value: 100, message: 'Use 100 characters or fewer' } })} />}
          </Field>
          <Field label="Alt text" required hint="Describe what’s in the photo for screen-reader users." error={e.alt?.message} counter={{ value: watch('alt').length, max: 200 }}>
            {(p) => <Input {...p} {...register('alt', { required: 'Describe the image', minLength: { value: 3, message: 'Describe the image for screen readers' }, maxLength: { value: 200, message: 'Use 200 characters or fewer' } })} />}
          </Field>
          <Field label="Category" required hint="Groups images into the filters on the public gallery. Pick an existing one or type a new one." error={e.category?.message}>
            {(p) => (
              <>
                <Input list={listId} autoComplete="off" {...p} {...register('category', { required: 'Category is required', maxLength: { value: 40, message: 'Use 40 characters or fewer' } })} />
                <datalist id={listId}>
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </>
            )}
          </Field>
          <Controller control={control} name="published" render={({ field }) => <Switch label="Published" description="Show this image on the public gallery." checked={field.value} onChange={field.onChange} />} />
        </div>
      </form>
    </Dialog>
  );
}
