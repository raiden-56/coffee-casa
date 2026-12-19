import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, FolderTree, ImageOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { describeError } from '../../lib/errors';
import { num } from '../../lib/format';
import { keys, useCategories } from '../../lib/queries';
import type { AdminCategory } from '../../lib/types';
import { Badge } from '../../ui/Badge';
import { Button, IconButton } from '../../ui/Button';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { PageHeader } from '../../ui/PageHeader';
import { EmptyState, ErrorState, SkeletonRows } from '../../ui/States';
import { Switch } from '../../ui/Switch';
import { Panel } from '../../ui/Table';
import { useToast } from '../../ui/Toast';
import { CategoryDialog } from './CategoryDialog';

export default function CategoriesPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { data, isPending, error, refetch } = useCategories();
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: keys.categories });
    void qc.invalidateQueries({ queryKey: keys.dashboard });
  };

  const toggle = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => api(`/admin/categories/${id}`, { method: 'PATCH', body: { active } }),
    onMutate: async ({ id, active }) => {
      await qc.cancelQueries({ queryKey: keys.categories });
      const prev = qc.getQueryData<AdminCategory[]>(keys.categories);
      qc.setQueryData<AdminCategory[]>(keys.categories, (xs) => xs?.map((c) => (c.id === id ? { ...c, active } : c)));
      return { prev };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(keys.categories, ctx.prev);
      toast.error('Could not update category', describeError(e));
    },
    onSettled: invalidate,
  });

  const reorder = useMutation({
    mutationFn: (ids: string[]) => api('/admin/categories/reorder', { method: 'PUT', body: { ids } }),
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey: keys.categories });
      const prev = qc.getQueryData<AdminCategory[]>(keys.categories);
      const byId = new Map(prev?.map((c) => [c.id, c]));
      qc.setQueryData<AdminCategory[]>(keys.categories, ids.map((id, i) => ({ ...byId.get(id)!, sortOrder: i })));
      return { prev };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(keys.categories, ctx.prev);
      toast.error('Could not reorder categories', describeError(e));
    },
    onSettled: () => {
      invalidate();
      void qc.invalidateQueries({ queryKey: keys.menu });
    },
  });

  const del = useMutation({
    mutationFn: (id: string) => api(`/admin/categories/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success('Category deleted', deleting?.name);
      setDeleting(null);
      invalidate();
    },
    onError: (e) => {
      setDeleting(null);
      toast.error('Can’t delete this category', describeError(e));
    },
  });

  const cats = data ?? [];
  const move = (i: number, dir: -1 | 1) => {
    const ids = cats.map((c) => c.id);
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    reorder.mutate(ids);
  };
  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  return (
    <>
      <PageHeader
        title="Categories"
        description="Sections of the menu, in the order guests see them."
        actions={
          <Button variant="primary" icon={<Plus className="size-4" />} onClick={openNew}>
            New category
          </Button>
        }
      />
      <Panel>
        {isPending ? (
          <SkeletonRows rows={8} />
        ) : error ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : !cats.length ? (
          <EmptyState icon={FolderTree} title="No categories yet" description="Create categories such as “Hot Coffee” or “Pizzas” to organise the menu." action={<Button variant="primary" icon={<Plus className="size-4" />} onClick={openNew}>New category</Button>} />
        ) : (
          <>
            <p className="border-b border-latte/70 px-4 py-2 text-xs text-ink-soft sm:px-5">
              {num(cats.length)} categories · {num(cats.reduce((a, c) => a + c._count.items, 0))} items in total
            </p>
            <ol className="divide-y divide-latte/60">
              {cats.map((c, i) => (
                <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:flex-nowrap sm:px-5">
                  <span className="w-6 text-right text-xs font-semibold text-ink-soft/70 tabular-nums">{i + 1}</span>
                  {c.imageUrl ? (
                    <img src={c.imageUrl} alt="" loading="lazy" className="h-10 w-14 shrink-0 rounded-md bg-cream object-cover ring-1 ring-latte" />
                  ) : (
                    <span className="grid h-10 w-14 shrink-0 place-items-center rounded-md bg-cream text-ink-soft/45 ring-1 ring-latte" aria-hidden>
                      <ImageOff className="size-4" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1 basis-40">
                    <div className="flex flex-wrap items-center gap-2">
                      <button type="button" className="text-left text-sm font-semibold text-ink hover:text-caramel-deep" onClick={() => { setEditing(c); setDialogOpen(true); }}>
                        {c.name}
                      </button>
                      {!c.active && <Badge tone="stone">Hidden</Badge>}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-ink-soft">
                      <Link to={`/admin/menu?categoryId=${c.id}`} className="font-medium text-caramel-deep hover:underline">
                        {num(c._count.items)} item{c._count.items === 1 ? '' : 's'}
                      </Link>
                      {c.description && <> · {c.description}</>}
                    </p>
                  </div>
                  <div className="ml-10 flex items-center gap-1 sm:ml-0">
                    <Switch size="sm" checked={c.active} onChange={(active) => toggle.mutate({ id: c.id, active })} ariaLabel={`Show ${c.name} on the website`} className="mr-2" />
                    <IconButton label={`Move ${c.name} up`} disabled={i === 0 || reorder.isPending} onClick={() => move(i, -1)}>
                      <ArrowUp className="size-4" />
                    </IconButton>
                    <IconButton label={`Move ${c.name} down`} disabled={i === cats.length - 1 || reorder.isPending} onClick={() => move(i, 1)}>
                      <ArrowDown className="size-4" />
                    </IconButton>
                    <IconButton label={`Edit ${c.name}`} onClick={() => { setEditing(c); setDialogOpen(true); }}>
                      <Pencil className="size-4" />
                    </IconButton>
                    <IconButton label={`Delete ${c.name}`} onClick={() => setDeleting(c)} className="hover:text-nonveg">
                      <Trash2 className="size-4" />
                    </IconButton>
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
      </Panel>

      <CategoryDialog open={dialogOpen} onClose={() => setDialogOpen(false)} category={editing} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && del.mutate(deleting.id)}
        loading={del.isPending}
        title={`Delete “${deleting?.name ?? ''}”?`}
        description={deleting && deleting._count.items > 0 ? `This category still has ${deleting._count.items} item${deleting._count.items === 1 ? '' : 's'}. Move or delete them first — the server will refuse otherwise.` : 'This removes the category from the menu. It can’t be undone.'}
        confirmLabel="Delete category"
      />
    </>
  );
}
