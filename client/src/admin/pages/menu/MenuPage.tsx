import { useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, ImageOff, Pencil, Plus, Search, Star, Trash2, UtensilsCrossed, X } from 'lucide-react';
import clsx from 'clsx';
import { api } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import { describeError } from '../../lib/errors';
import { num } from '../../lib/format';
import { useDebouncedFilter, useUrlFilters } from '../../lib/hooks';
import { keys, useCategories } from '../../lib/queries';
import type { AdminMenuItem } from '../../lib/types';
import { Badge, DietaryMark } from '../../ui/Badge';
import { Button, IconButton } from '../../ui/Button';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { Checkbox, Input, Select } from '../../ui/Field';
import { PageHeader } from '../../ui/PageHeader';
import { EmptyState, ErrorState, Notice, SkeletonRows } from '../../ui/States';
import { Switch } from '../../ui/Switch';
import { Panel, Table, Td, Th, Tr } from '../../ui/Table';
import { useToast } from '../../ui/Toast';
import { MenuItemDrawer } from './MenuItemDrawer';

const FILTERS = ['q', 'categoryId', 'dietary', 'status'] as const;

export default function MenuPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [f, setF] = useUrlFilters(FILTERS);
  const [search, setSearch] = useDebouncedFilter(f.q, (q) => setF({ q }));

  const cats = useCategories();
  const filters = { q: f.q, categoryId: f.categoryId, dietary: f.dietary, status: f.status };
  const queryKey = [...keys.menu, filters] as const;
  const list = useQuery({ queryKey, queryFn: () => api<AdminMenuItem[]>('/admin/menu-items', { query: filters }), placeholderData: keepPreviousData });
  const items = useMemo(() => list.data ?? [], [list.data]);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  useEffect(() => setSelected(new Set()), [f.q, f.categoryId, f.dietary, f.status]);
  const [editing, setEditing] = useState<AdminMenuItem | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [deleting, setDeleting] = useState<AdminMenuItem | null>(null);

  const canReorder = Boolean(f.categoryId) && !f.q && !f.dietary && !f.status;
  const filtered = Boolean(f.q || f.categoryId || f.dietary || f.status);

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: keys.menu });
    void qc.invalidateQueries({ queryKey: keys.dashboard });
  };

  const patch = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Pick<AdminMenuItem, 'available' | 'featured' | 'isNew'>> }) => api<AdminMenuItem>(`/admin/menu-items/${id}`, { method: 'PATCH', body: data }),
    onMutate: async ({ id, data }) => {
      await qc.cancelQueries({ queryKey });
      const prev = qc.getQueryData<AdminMenuItem[]>(queryKey);
      qc.setQueryData<AdminMenuItem[]>(queryKey, (xs) => xs?.map((x) => (x.id === id ? { ...x, ...data } : x)));
      return { prev };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKey, ctx.prev);
      toast.error('Could not update item', describeError(e));
    },
    onSettled: invalidate,
  });

  const bulk = useMutation({
    mutationFn: (set: { available?: boolean; featured?: boolean; isNew?: boolean }) => api<{ updated: number }>('/admin/menu-items/bulk', { method: 'POST', body: { ids: [...selected], set } }),
    onSuccess: (r) => {
      toast.success(`Updated ${r.updated} item${r.updated === 1 ? '' : 's'}`);
      setSelected(new Set());
      invalidate();
    },
    onError: (e) => toast.error('Bulk update failed', describeError(e)),
  });

  const reorder = useMutation({
    mutationFn: (ids: string[]) => api('/admin/menu-items/reorder', { method: 'PUT', body: { ids } }),
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey });
      const prev = qc.getQueryData<AdminMenuItem[]>(queryKey);
      const byId = new Map(prev?.map((x) => [x.id, x]));
      qc.setQueryData<AdminMenuItem[]>(queryKey, ids.map((id, i) => ({ ...byId.get(id)!, sortOrder: i })));
      return { prev };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(queryKey, ctx.prev);
      toast.error('Could not reorder', describeError(e));
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: keys.menu }),
  });

  const del = useMutation({
    mutationFn: (id: string) => api(`/admin/menu-items/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success('Menu item deleted', deleting?.name);
      setDeleting(null);
      invalidate();
      void qc.invalidateQueries({ queryKey: keys.categories });
    },
    onError: (e) => toast.error('Could not delete item', describeError(e)),
  });

  const move = (index: number, dir: -1 | 1) => {
    const ids = items.map((x) => x.id);
    const j = index + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[index], ids[j]] = [ids[j]!, ids[index]!];
    reorder.mutate(ids);
  };

  const openNew = () => {
    setEditing(null);
    setDrawerOpen(true);
  };
  const openEdit = (item: AdminMenuItem) => {
    setEditing(item);
    setDrawerOpen(true);
  };

  const allSelected = items.length > 0 && items.every((i) => selected.has(i.id));
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(items.map((i) => i.id)));
  const toggleOne = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <>
      <PageHeader
        title="Menu items"
        description="Everything guests see on the menu page. Changes go live immediately."
        actions={
          <Button variant="primary" icon={<Plus className="size-4" />} onClick={openNew} disabled={!cats.data}>
            New item
          </Button>
        }
      />

      <Panel>
        <div className="flex flex-col gap-2 border-b border-latte/70 p-3 sm:p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
            <Input type="search" placeholder="Search name or description" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" aria-label="Search menu items" />
          </div>
          <div className="grid grid-cols-1 gap-2 xs:grid-cols-3 lg:flex">
            <Select aria-label="Category" value={f.categoryId} onChange={(e) => setF({ categoryId: e.target.value })} className="lg:w-52">
              <option value="">All categories</option>
              {cats.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c._count.items})
                </option>
              ))}
            </Select>
            <Select aria-label="Dietary" value={f.dietary} onChange={(e) => setF({ dietary: e.target.value })} className="lg:w-36">
              <option value="">Any dietary</option>
              <option value="VEG">Veg</option>
              <option value="NON_VEG">Non-veg</option>
              <option value="EGG">Egg</option>
            </Select>
            <Select aria-label="Status" value={f.status} onChange={(e) => setF({ status: e.target.value })} className="lg:w-40">
              <option value="">Any status</option>
              <option value="available">Available</option>
              <option value="unavailable">Unavailable</option>
              <option value="featured">Featured</option>
              <option value="new">New</option>
            </Select>
          </div>
          {filtered && (
            <Button
              variant="ghost"
              size="sm"
              icon={<X className="size-3.5" />}
              onClick={() => {
                setSearch('');
                setF({ q: null, categoryId: null, dietary: null, status: null });
              }}
            >
              Clear
            </Button>
          )}
        </div>

        {selected.size > 0 ? (
          <div className="flex flex-wrap items-center gap-2 border-b border-latte/70 bg-[#fbf3e8] px-4 py-2.5 sm:px-5" role="region" aria-label="Bulk actions">
            <p className="mr-2 text-[0.8125rem] font-semibold text-ink tabular-nums">{selected.size} selected</p>
            <Button size="sm" onClick={() => bulk.mutate({ available: true })} disabled={bulk.isPending}>
              Mark available
            </Button>
            <Button size="sm" onClick={() => bulk.mutate({ available: false })} disabled={bulk.isPending}>
              Mark unavailable
            </Button>
            <Button size="sm" onClick={() => bulk.mutate({ featured: true })} disabled={bulk.isPending}>
              Feature
            </Button>
            <Button size="sm" onClick={() => bulk.mutate({ featured: false })} disabled={bulk.isPending}>
              Unfeature
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
              Clear selection
            </Button>
          </div>
        ) : (
          <p className="border-b border-latte/70 px-4 py-2 text-xs text-ink-soft sm:px-5">
            {list.data ? `${num(items.length)} item${items.length === 1 ? '' : 's'}` : 'Loading…'}
            {!canReorder && items.length > 1 && ' · Choose a single category (with no other filters) to change the order.'}
            {canReorder && ' · Use the arrows to set the order guests see in this category.'}
          </p>
        )}

        {list.isPending ? (
          <SkeletonRows rows={8} />
        ) : list.error ? (
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        ) : !items.length ? (
          filtered ? (
            <EmptyState icon={Search} title="No items match these filters" description="Try a different search or clear the filters." />
          ) : (
            <EmptyState icon={UtensilsCrossed} title="No menu items yet" description="Add your first dish or drink." action={<Button variant="primary" icon={<Plus className="size-4" />} onClick={openNew}>New item</Button>} />
          )
        ) : (
          <>
            {/* Desktop table */}
            <div className={clsx('hidden md:block', list.isFetching && 'opacity-80 transition-opacity')}>
              <Table minWidth={860}>
                <thead>
                  <tr>
                    <Th className="w-10">
                      <Checkbox checked={allSelected} onChange={toggleAll} aria-label="Select all visible items" />
                    </Th>
                    <Th>Item</Th>
                    <Th>Category</Th>
                    <Th className="text-right">Price</Th>
                    <Th>Available</Th>
                    <Th>Featured</Th>
                    <Th className="text-right">
                      <span className="sr-only">Actions</span>
                    </Th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, i) => (
                    <Tr key={item.id} selected={selected.has(item.id)}>
                      <Td>
                        <Checkbox checked={selected.has(item.id)} onChange={() => toggleOne(item.id)} aria-label={`Select ${item.name}`} />
                      </Td>
                      <Td className="max-w-[420px]">
                        <div className="flex items-center gap-3">
                          <Thumb url={item.imageUrl} />
                          <div className="min-w-0">
                            <button type="button" onClick={() => openEdit(item)} className="flex items-center gap-2 text-left font-semibold text-ink hover:text-caramel-deep">
                              <DietaryMark dietary={item.dietary} />
                              <span className="truncate">{item.name}</span>
                            </button>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                              {item.isNew && (
                                <Badge tone="olive" dot={false} className="h-5 px-1.5 text-[0.6875rem]">
                                  New
                                </Badge>
                              )}
                              {item.tags.slice(0, 3).map((t) => (
                                <span key={t} className="text-xs text-ink-soft">
                                  #{t}
                                </span>
                              ))}
                              {!item.isNew && !item.tags.length && item.description && <span className="truncate text-xs text-ink-soft">{item.description}</span>}
                            </div>
                          </div>
                        </div>
                      </Td>
                      <Td className="text-ink-soft">{item.category.name}</Td>
                      <Td className="text-right font-medium tabular-nums">{item.price === null ? <span className="text-xs font-normal text-ink-soft">Not listed</span> : formatPrice(item.price)}</Td>
                      <Td>
                        <Switch size="sm" checked={item.available} onChange={(v) => patch.mutate({ id: item.id, data: { available: v } })} ariaLabel={`${item.name} available`} />
                      </Td>
                      <Td>
                        <FeatureToggle on={item.featured} name={item.name} onToggle={() => patch.mutate({ id: item.id, data: { featured: !item.featured } })} />
                      </Td>
                      <Td className="text-right whitespace-nowrap">
                        {canReorder && (
                          <>
                            <IconButton label={`Move ${item.name} up`} disabled={i === 0 || reorder.isPending} onClick={() => move(i, -1)}>
                              <ArrowUp className="size-4" />
                            </IconButton>
                            <IconButton label={`Move ${item.name} down`} disabled={i === items.length - 1 || reorder.isPending} onClick={() => move(i, 1)}>
                              <ArrowDown className="size-4" />
                            </IconButton>
                          </>
                        )}
                        <IconButton label={`Edit ${item.name}`} onClick={() => openEdit(item)}>
                          <Pencil className="size-4" />
                        </IconButton>
                        <IconButton label={`Delete ${item.name}`} onClick={() => setDeleting(item)} className="hover:text-nonveg">
                          <Trash2 className="size-4" />
                        </IconButton>
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </div>

            {/* Mobile cards */}
            <ul className="divide-y divide-latte/60 md:hidden">
              <li className="flex items-center gap-3 px-4 py-2.5">
                <Checkbox checked={allSelected} onChange={toggleAll} id="menu-select-all" />
                <label htmlFor="menu-select-all" className="text-xs font-semibold text-ink-soft">
                  Select all
                </label>
              </li>
              {items.map((item, i) => (
                <li key={item.id} className={clsx('px-4 py-3', selected.has(item.id) && 'bg-[#fbf3e8]')}>
                  <div className="flex gap-3">
                    <Checkbox checked={selected.has(item.id)} onChange={() => toggleOne(item.id)} aria-label={`Select ${item.name}`} className="mt-1" />
                    <Thumb url={item.imageUrl} />
                    <div className="min-w-0 flex-1">
                      <button type="button" onClick={() => openEdit(item)} className="flex items-center gap-2 text-left text-sm font-semibold text-ink">
                        <DietaryMark dietary={item.dietary} />
                        <span>{item.name}</span>
                      </button>
                      <p className="mt-0.5 text-xs text-ink-soft">
                        {item.category.name} · <span className="tabular-nums">{item.price === null ? 'Price not listed' : formatPrice(item.price)}</span>
                        {item.isNew && ' · New'}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center gap-3 pl-7">
                    <Switch size="sm" checked={item.available} onChange={(v) => patch.mutate({ id: item.id, data: { available: v } })} ariaLabel={`${item.name} available`} />
                    <span className="text-xs text-ink-soft">{item.available ? 'Available' : 'Unavailable'}</span>
                    <FeatureToggle on={item.featured} name={item.name} onToggle={() => patch.mutate({ id: item.id, data: { featured: !item.featured } })} />
                    <div className="ml-auto flex">
                      {canReorder && (
                        <>
                          <IconButton label={`Move ${item.name} up`} disabled={i === 0 || reorder.isPending} onClick={() => move(i, -1)}>
                            <ArrowUp className="size-4" />
                          </IconButton>
                          <IconButton label={`Move ${item.name} down`} disabled={i === items.length - 1 || reorder.isPending} onClick={() => move(i, 1)}>
                            <ArrowDown className="size-4" />
                          </IconButton>
                        </>
                      )}
                      <IconButton label={`Delete ${item.name}`} onClick={() => setDeleting(item)}>
                        <Trash2 className="size-4" />
                      </IconButton>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>

      {cats.data && !cats.data.length && (
        <Notice className="mt-4" tone="warning">
          There are no categories yet. Create one on the Categories page before adding items.
        </Notice>
      )}

      <MenuItemDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} item={editing} categories={cats.data ?? []} defaultCategoryId={f.categoryId || undefined} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && del.mutate(deleting.id)}
        loading={del.isPending}
        title={`Delete “${deleting?.name ?? ''}”?`}
        description="It will be removed from the menu immediately. This can’t be undone — to hide it temporarily, mark it unavailable instead."
        confirmLabel="Delete item"
      />
    </>
  );
}

function Thumb({ url }: { url: string | null }) {
  return url ? (
    <img src={url} alt="" loading="lazy" className="size-10 shrink-0 rounded-md bg-cream object-cover ring-1 ring-latte" />
  ) : (
    <span className="grid size-10 shrink-0 place-items-center rounded-md bg-cream text-ink-soft/50 ring-1 ring-latte" aria-hidden>
      <ImageOff className="size-4" />
    </span>
  );
}

function FeatureToggle({ on, name, onToggle }: { on: boolean; name: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={on}
      aria-label={`${on ? 'Unfeature' : 'Feature'} ${name}`}
      title={on ? 'Featured — click to remove' : 'Click to feature'}
      className={clsx('grid size-8 place-items-center rounded-md transition-colors hover:bg-cream', on ? 'text-caramel-deep' : 'text-ink-soft/45 hover:text-ink-soft')}
    >
      <Star className="size-4" fill={on ? 'currentColor' : 'none'} />
    </button>
  );
}
