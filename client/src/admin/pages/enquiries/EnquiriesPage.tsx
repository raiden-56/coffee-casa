import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Inbox, MousePointerClick, Search, X } from 'lucide-react';
import clsx from 'clsx';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { ENQUIRY_STATUS, ENQUIRY_STATUSES, relativeTime } from '../../lib/format';
import { useDebouncedFilter, useMediaQuery, useUrlFilters } from '../../lib/hooks';
import { keys } from '../../lib/queries';
import type { Enquiry, Paginated } from '../../lib/types';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Field';
import { Drawer } from '../../ui/Overlay';
import { PageHeader } from '../../ui/PageHeader';
import { Pagination } from '../../ui/Pagination';
import { EmptyState, ErrorState, Notice, SkeletonRows } from '../../ui/States';
import { Panel } from '../../ui/Table';
import { Tabs } from '../../ui/Tabs';
import { EnquiryDetail } from './EnquiryDetail';

const PAGE_SIZE = 20;

export default function EnquiriesPage() {
  const [f, setF] = useUrlFilters(['q', 'status', 'page', 'id'] as const);
  const [search, setSearch] = useDebouncedFilter(f.q, (q) => setF({ q, id: null }));
  const wide = useMediaQuery('(min-width: 1024px)');
  const page = Math.max(1, Number(f.page) || 1);
  const filters = { q: f.q, status: f.status };
  const list = useQuery({
    queryKey: [...keys.enquiries, filters, page],
    queryFn: () => api<Paginated<Enquiry>>('/admin/enquiries', { query: { ...filters, page, pageSize: PAGE_SIZE } }),
    placeholderData: keepPreviousData,
  });
  const rows = list.data?.rows ?? [];
  const selected = rows.find((r) => r.id === f.id) ?? null;
  // Keep the page number when selecting a row.
  const select = (id: string | null) => setF({ id, page: f.page || null });
  const filtered = Boolean(f.q || f.status);

  const listPanel = (
    <Panel className="min-w-0">
      <div className="border-b border-latte/70 p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
          <Input type="search" placeholder="Search name, email, phone or message" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" aria-label="Search enquiries" />
        </div>
      </div>
      {list.isPending ? (
        <SkeletonRows rows={6} />
      ) : list.error ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : !rows.length ? (
        filtered ? (
          <EmptyState
            icon={Search}
            title="No enquiries match"
            action={
              <Button size="sm" icon={<X className="size-3.5" />} onClick={() => { setSearch(''); setF({ q: null, status: null, id: null }); }}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState icon={Inbox} title="No enquiries yet" description="Messages sent from the website’s contact form will land here." />
        )
      ) : (
        <>
          <ul className={clsx('divide-y divide-latte/60', list.isPlaceholderData && 'opacity-70')}>
            {rows.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => select(e.id)}
                  aria-current={e.id === f.id ? 'true' : undefined}
                  className={clsx('relative block w-full px-4 py-3 text-left transition-colors', e.id === f.id ? 'bg-[#fbf3e8]' : 'hover:bg-cream/50')}
                >
                  {e.id === f.id && <span aria-hidden className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-caramel-deep" />}
                  <div className="flex items-center justify-between gap-3">
                    <p className={clsx('truncate text-sm text-ink', e.status === 'NEW' ? 'font-bold' : 'font-semibold')}>{e.name}</p>
                    <span className="shrink-0 text-xs text-ink-soft" title={formatDateTime(e.createdAt)}>
                      {relativeTime(e.createdAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[0.8125rem] text-ink-soft">{e.subject || e.message}</p>
                  <div className="mt-1.5">
                    <Badge tone={ENQUIRY_STATUS[e.status].tone}>{ENQUIRY_STATUS[e.status].label}</Badge>
                  </div>
                </button>
              </li>
            ))}
          </ul>
          <Pagination page={page} pageSize={PAGE_SIZE} total={list.data?.total ?? 0} onPage={(p) => setF({ page: p === 1 ? null : p, id: null })} noun="enquiries" />
        </>
      )}
    </Panel>
  );

  return (
    <>
      <PageHeader title="Enquiries" description="Messages from the contact form. Reply by phone, WhatsApp or email, then mark them resolved." />
      <Tabs
        className="mb-4"
        label="Filter by status"
        value={f.status || 'ALL'}
        onChange={(v) => setF({ status: v === 'ALL' ? null : v, id: null })}
        items={[{ value: 'ALL', label: 'All' }, ...ENQUIRY_STATUSES.map((s) => ({ value: s, label: ENQUIRY_STATUS[s].label }))]}
      />
      {wide ? (
        <div className="grid grid-cols-[minmax(320px,400px)_minmax(0,1fr)] items-start gap-4">
          {listPanel}
          <Panel className="sticky top-6 p-5">
            {selected ? (
              <EnquiryDetail key={selected.id} enquiry={selected} onDeleted={() => select(null)} />
            ) : f.id && !list.isPending ? (
              <Notice>This enquiry isn’t in the current list. It may have been deleted, or the filters hide it.</Notice>
            ) : (
              <EmptyState icon={MousePointerClick} title="Select an enquiry" description="Choose a message on the left to read it and reply." />
            )}
          </Panel>
        </div>
      ) : (
        <>
          {listPanel}
          <Drawer open={Boolean(selected)} onClose={() => select(null)} title={selected?.name ?? 'Enquiry'} description={selected && `Received ${formatDateTime(selected.createdAt)}`}>
            {selected && <EnquiryDetail key={selected.id} enquiry={selected} onDeleted={() => select(null)} compact />}
          </Drawer>
        </>
      )}
    </>
  );
}
