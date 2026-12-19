import { Fragment, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, History, Search, X } from 'lucide-react';
import clsx from 'clsx';
import { api } from '@/lib/api';
import { actionLabel, activitySubject } from '../../lib/format';
import { useDebouncedFilter, useUrlFilters } from '../../lib/hooks';
import { keys } from '../../lib/queries';
import type { ActivityLog, Paginated } from '../../lib/types';
import { Button } from '../../ui/Button';
import { Input, Select } from '../../ui/Field';
import { PageHeader } from '../../ui/PageHeader';
import { Pagination } from '../../ui/Pagination';
import { EmptyState, ErrorState, SkeletonRows } from '../../ui/States';
import { Panel, Table, Td, Th, Tr } from '../../ui/Table';

const PAGE_SIZE = 50;
const PREFIXES = [
  ['auth.', 'Sign-ins & passwords'],
  ['reservation.', 'Reservations'],
  ['enquiry.', 'Enquiries'],
  ['menu.', 'Menu items'],
  ['category.', 'Categories'],
  ['gallery.', 'Gallery'],
  ['media.', 'Uploads'],
  ['content.', 'Website content'],
  ['settings.', 'Settings'],
  ['user.', 'Users'],
] as const;

const stamp = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' });

export default function ActivityPage() {
  const [f, setF] = useUrlFilters(['q', 'action', 'page'] as const);
  const [search, setSearch] = useDebouncedFilter(f.q, (q) => setF({ q }));
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const page = Math.max(1, Number(f.page) || 1);
  const list = useQuery({
    queryKey: [...keys.activity, f.q, f.action, page],
    queryFn: () => api<Paginated<ActivityLog>>('/admin/activity', { query: { q: f.q, action: f.action, page, pageSize: PAGE_SIZE } }),
    placeholderData: keepPreviousData,
  });
  const rows = list.data?.rows ?? [];
  const toggle = (id: string) =>
    setExpanded((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <>
      <PageHeader title="Activity log" description="A record of sign-ins and every change made in the admin, newest first." />
      <Panel>
        <div className="flex flex-col gap-2 border-b border-latte/70 p-3 sm:flex-row sm:p-4">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
            <Input type="search" placeholder="Search by user, action or record ID" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" aria-label="Search activity" />
          </div>
          <Select aria-label="Area" value={f.action} onChange={(e) => setF({ action: e.target.value })} className="sm:w-56">
            <option value="">All areas</option>
            {PREFIXES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
          {(f.q || f.action) && (
            <Button variant="ghost" icon={<X className="size-3.5" />} onClick={() => { setSearch(''); setF({ q: null, action: null }); }}>
              Clear
            </Button>
          )}
        </div>
        {list.isPending ? (
          <SkeletonRows rows={10} />
        ) : list.error ? (
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        ) : !rows.length ? (
          <EmptyState icon={History} title={f.q || f.action ? 'No matching activity' : 'No activity yet'} />
        ) : (
          <div className={clsx(list.isPlaceholderData && 'opacity-70')}>
            <ul className="divide-y divide-latte/60 md:hidden">
              {rows.map((a) => {
                const open = expanded.has(a.id);
                const hasDetails = a.details !== null && a.details !== undefined;
                const subject = activitySubject(a.details, a.entityId);
                return (
                  <li key={a.id} className="px-4 py-3">
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink">{actionLabel(a.action)}</p>
                        <p className="mt-0.5 text-xs text-ink-soft">
                          {a.userName ?? 'System'}
                          {subject ? <> · <span className="break-all">{subject}</span></> : null}
                        </p>
                        <p className="mt-1 text-[0.6875rem] text-ink-soft tabular-nums">{stamp(a.createdAt)}</p>
                      </div>
                      {hasDetails && (
                        <button type="button" onClick={() => toggle(a.id)} aria-expanded={open} aria-controls={`log-m-${a.id}`} aria-label={open ? 'Hide details' : 'Show details'} className="-mr-1 grid size-8 shrink-0 place-items-center rounded text-ink-soft hover:bg-cream hover:text-ink">
                          {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                        </button>
                      )}
                    </div>
                    {open && (
                      <pre id={`log-m-${a.id}`} className="mt-2 max-h-60 overflow-auto rounded-md border border-latte bg-cream/40 p-2.5 font-mono text-[0.6875rem] leading-relaxed text-ink">{JSON.stringify(a.details, null, 2)}</pre>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="hidden md:block">
            <Table minWidth={760}>
              <thead>
                <tr>
                  <Th className="w-8">
                    <span className="sr-only">Details</span>
                  </Th>
                  <Th>When</Th>
                  <Th>User</Th>
                  <Th>Action</Th>
                  <Th>Record</Th>
                  <Th>IP</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => {
                  const open = expanded.has(a.id);
                  const hasDetails = a.details !== null && a.details !== undefined;
                  const subject = activitySubject(a.details, a.entityId);
                  return (
                    <Fragment key={a.id}>
                      <Tr>
                        <Td className="pr-0">
                          {hasDetails && (
                            <button type="button" onClick={() => toggle(a.id)} aria-expanded={open} aria-controls={`log-${a.id}`} aria-label={open ? 'Hide details' : 'Show details'} className="grid size-7 place-items-center rounded text-ink-soft hover:bg-cream hover:text-ink">
                              {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                            </button>
                          )}
                        </Td>
                        <Td className="text-xs whitespace-nowrap text-ink-soft tabular-nums">{stamp(a.createdAt)}</Td>
                        <Td className="font-medium text-ink">{a.userName ?? <span className="text-ink-soft">System</span>}</Td>
                        <Td>
                          <p className="text-ink">{actionLabel(a.action)}</p>
                          <p className="font-mono text-[0.6875rem] text-ink-soft">{a.action}</p>
                        </Td>
                        <Td className="max-w-56 truncate text-ink-soft">{subject ?? (a.entity ? <span className="capitalize">{a.entity}</span> : '—')}</Td>
                        <Td className="font-mono text-xs text-ink-soft">{a.ip ?? '—'}</Td>
                      </Tr>
                      {open && (
                        <tr id={`log-${a.id}`}>
                          <td colSpan={6} className="border-b border-latte/60 bg-cream/40 px-5 py-3">
                            <dl className="mb-2 flex flex-wrap gap-x-6 gap-y-1 text-xs text-ink-soft">
                              {a.entity && (
                                <div>
                                  <dt className="inline font-semibold">Entity: </dt>
                                  <dd className="inline">{a.entity}</dd>
                                </div>
                              )}
                              {a.entityId && (
                                <div>
                                  <dt className="inline font-semibold">ID: </dt>
                                  <dd className="inline font-mono">{a.entityId}</dd>
                                </div>
                              )}
                            </dl>
                            <pre className="max-h-72 overflow-auto rounded-md border border-latte bg-paper p-3 font-mono text-xs leading-relaxed text-ink">{JSON.stringify(a.details, null, 2)}</pre>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </Table>
            </div>
            <Pagination page={page} pageSize={PAGE_SIZE} total={list.data?.total ?? 0} onPage={(p) => setF({ page: p === 1 ? null : p })} noun="entries" />
          </div>
        )}
      </Panel>
    </>
  );
}
