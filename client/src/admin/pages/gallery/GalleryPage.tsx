import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Images, Pencil, Plus, Trash2 } from 'lucide-react';
import clsx from 'clsx';
import { api } from '@/lib/api';
import { describeError } from '../../lib/errors';
import { num } from '../../lib/format';
import { useUrlFilters } from '../../lib/hooks';
import { keys } from '../../lib/queries';
import type { AdminGalleryImage } from '../../lib/types';
import { Badge } from '../../ui/Badge';
import { Button, IconButton } from '../../ui/Button';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { PageHeader } from '../../ui/PageHeader';
import { EmptyState, ErrorState, Skeleton } from '../../ui/States';
import { Switch } from '../../ui/Switch';
import { Panel } from '../../ui/Table';
import { Tabs } from '../../ui/Tabs';
import { useToast } from '../../ui/Toast';
import { GalleryDialog } from './GalleryDialog';

export default function GalleryPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [f, setF] = useUrlFilters(['category'] as const);
  const q = useQuery({ queryKey: keys.gallery, queryFn: () => api<AdminGalleryImage[]>('/admin/gallery') });
  const all = useMemo(() => q.data ?? [], [q.data]);
  const categories = useMemo(() => [...new Set(all.map((i) => i.category))].sort(), [all]);
  const shown = f.category ? all.filter((i) => i.category === f.category) : all;
  const canReorder = !f.category;

  const [editing, setEditing] = useState<AdminGalleryImage | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState<AdminGalleryImage | null>(null);

  const patch = useMutation({
    mutationFn: ({ id, published }: { id: string; published: boolean }) => api(`/admin/gallery/${id}`, { method: 'PATCH', body: { published } }),
    onMutate: async ({ id, published }) => {
      await qc.cancelQueries({ queryKey: keys.gallery });
      const prev = qc.getQueryData<AdminGalleryImage[]>(keys.gallery);
      qc.setQueryData<AdminGalleryImage[]>(keys.gallery, (xs) => xs?.map((x) => (x.id === id ? { ...x, published } : x)));
      return { prev };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(keys.gallery, ctx.prev);
      toast.error('Could not update image', describeError(e));
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: keys.gallery });
      void qc.invalidateQueries({ queryKey: keys.dashboard });
    },
  });

  const reorder = useMutation({
    mutationFn: (ids: string[]) => api('/admin/gallery/reorder', { method: 'PUT', body: { ids } }),
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey: keys.gallery });
      const prev = qc.getQueryData<AdminGalleryImage[]>(keys.gallery);
      const byId = new Map(prev?.map((x) => [x.id, x]));
      qc.setQueryData<AdminGalleryImage[]>(keys.gallery, ids.map((id, i) => ({ ...byId.get(id)!, sortOrder: i })));
      return { prev };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(keys.gallery, ctx.prev);
      toast.error('Could not reorder', describeError(e));
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: keys.gallery }),
  });

  const del = useMutation({
    mutationFn: (id: string) => api(`/admin/gallery/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success('Image deleted', deleting?.title);
      setDeleting(null);
      void qc.invalidateQueries({ queryKey: keys.gallery });
      void qc.invalidateQueries({ queryKey: keys.dashboard });
    },
    onError: (e) => toast.error('Could not delete image', describeError(e)),
  });

  const move = (i: number, dir: -1 | 1) => {
    const ids = all.map((x) => x.id);
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    reorder.mutate(ids);
  };
  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const published = all.filter((i) => i.published).length;

  return (
    <>
      <PageHeader
        title="Gallery"
        description={q.data ? `${num(published)} published · ${num(all.length - published)} hidden` : 'Photos shown on the public gallery page.'}
        actions={
          <Button variant="primary" icon={<Plus className="size-4" />} onClick={openNew}>
            Add image
          </Button>
        }
      />

      {categories.length > 1 && (
        <Tabs
          className="mb-4"
          label="Filter by category"
          value={f.category || '__all'}
          onChange={(v) => setF({ category: v === '__all' ? null : v })}
          items={[{ value: '__all', label: 'All', count: all.length }, ...categories.map((c) => ({ value: c, label: <span className="capitalize">{c}</span>, count: all.filter((i) => i.category === c).length }))]}
        />
      )}

      {q.isPending ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="aspect-[4/5] rounded-[10px]" />
          ))}
        </div>
      ) : q.error ? (
        <Panel>
          <ErrorState error={q.error} onRetry={() => void q.refetch()} />
        </Panel>
      ) : !shown.length ? (
        <Panel>
          <EmptyState icon={Images} title="No images yet" description="Upload photos of the café, coffee and food. They appear on the public gallery once published." action={<Button variant="primary" icon={<Plus className="size-4" />} onClick={openNew}>Add image</Button>} />
        </Panel>
      ) : (
        <>
          {!canReorder && <p className="mb-3 text-xs text-ink-soft">Switch to “All” to change the order.</p>}
          <ul className="grid grid-cols-1 gap-3 xs:grid-cols-2 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
            {shown.map((img) => {
              const i = all.indexOf(img);
              return (
                <li key={img.id} className={clsx('flex flex-col overflow-hidden rounded-[10px] border bg-paper', img.published ? 'border-latte' : 'border-dashed border-[#d8c4ab]')}>
                  <button type="button" onClick={() => { setEditing(img); setDialogOpen(true); }} className="relative block aspect-[4/3] bg-cream" aria-label={`Edit ${img.title}`}>
                    <img src={img.url} alt={img.alt} loading="lazy" className={clsx('absolute inset-0 size-full object-cover', !img.published && 'opacity-60')} />
                    {canReorder && <span className="absolute top-2 left-2 rounded bg-paper/90 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-ink tabular-nums">{i + 1}</span>}
                  </button>
                  <div className="flex flex-1 flex-col gap-2 p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{img.title}</p>
                      <div className="mt-1 flex items-center gap-1.5">
                        <Badge tone="neutral" dot={false} className="capitalize">
                          {img.category}
                        </Badge>
                        {!img.published && <Badge tone="stone">Hidden</Badge>}
                      </div>
                    </div>
                    <div className="mt-auto flex items-center gap-1 border-t border-latte/60 pt-2">
                      <Switch size="sm" checked={img.published} onChange={(v) => patch.mutate({ id: img.id, published: v })} ariaLabel={`Publish ${img.title}`} />
                      <div className="ml-auto flex">
                        {canReorder && (
                          <>
                            <IconButton label={`Move ${img.title} earlier`} disabled={i === 0 || reorder.isPending} onClick={() => move(i, -1)}>
                              <ArrowLeft className="size-4" />
                            </IconButton>
                            <IconButton label={`Move ${img.title} later`} disabled={i === all.length - 1 || reorder.isPending} onClick={() => move(i, 1)}>
                              <ArrowRight className="size-4" />
                            </IconButton>
                          </>
                        )}
                        <IconButton label={`Edit ${img.title}`} onClick={() => { setEditing(img); setDialogOpen(true); }}>
                          <Pencil className="size-4" />
                        </IconButton>
                        <IconButton label={`Delete ${img.title}`} onClick={() => setDeleting(img)} className="hover:text-nonveg">
                          <Trash2 className="size-4" />
                        </IconButton>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <GalleryDialog open={dialogOpen} onClose={() => setDialogOpen(false)} image={editing} categories={categories} defaultCategory={f.category || ''} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && del.mutate(deleting.id)}
        loading={del.isPending}
        title={`Delete “${deleting?.title ?? ''}”?`}
        description="The image is removed from the gallery and, if it was uploaded here, the file is deleted. To hide it temporarily, unpublish it instead."
        confirmLabel="Delete image"
      />
    </>
  );
}
