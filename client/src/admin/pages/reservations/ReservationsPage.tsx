import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CalendarCheck2, Download, Plus, Search, X } from 'lucide-react';
import clsx from 'clsx';
import { api } from '@/lib/api';
import { formatDate, formatPhone, formatTime } from '@/lib/format';
import { cafeToday, num, relativeTime, RESERVATION_STATUS, RESERVATION_STATUSES } from '../../lib/format';
import { useDebouncedFilter, useUrlFilters } from '../../lib/hooks';
import { keys } from '../../lib/queries';
import type { Paginated, Reservation } from '../../lib/types';
import { Badge } from '../../ui/Badge';
import { Button, buttonClass } from '../../ui/Button';
import { Checkbox, Input, Select } from '../../ui/Field';
import { PageHeader } from '../../ui/PageHeader';
import { Pagination } from '../../ui/Pagination';
import { EmptyState, ErrorState, SkeletonRows } from '../../ui/States';
import { Panel, Table, Td, Th, Tr } from '../../ui/Table';
import { NewReservationDialog } from './NewReservationDialog';
import { ReservationDrawer } from './ReservationDrawer';

const FILTERS = ['q', 'status', 'from', 'to', 'cancelRequested', 'sort', 'page'] as const;
const PAGE_SIZE = 20;

export default function ReservationsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [f, setF, params] = useUrlFilters(FILTERS);
  const [search, setSearch] = useDebouncedFilter(f.q, (q) => setF({ q }));
  const [creating, setCreating] = useState(false);

  const page = Math.max(1, Number(f.page) || 1);
  const filters = { q: f.q, status: f.status, from: f.from, to: f.to, cancelRequested: f.cancelRequested === 'true' ? 'true' : '', sort: f.sort || 'upcoming' };
  const list = useQuery({
    queryKey: [...keys.reservations, filters, page],
    queryFn: () => api<Paginated<Reservation>>('/admin/reservations', { query: { ...filters, page, pageSize: PAGE_SIZE } }),
    placeholderData: keepPreviousData,
  });

  const qs = params.toString();
  const open = (rid: string) => navigate(`/admin/reservations/${rid}${qs ? `?${qs}` : ''}`);
  const close = () => navigate(`/admin/reservations${qs ? `?${qs}` : ''}`);

  const exportParams = new URLSearchParams(Object.entries(filters).filter(([k, v]) => v && k !== 'sort'));
  const exportHref = `/api/admin/reservations/export.csv${exportParams.toString() ? `?${exportParams}` : ''}`;
  const filtered = Boolean(f.q || f.status || f.from || f.to || f.cancelRequested);
  const today = cafeToday();
  const rows = list.data?.rows ?? [];

  return (
    <>
      <PageHeader
        title="Reservations"
        description="Table requests from the website and bookings added by staff."
        actions={
          <>
            <a href={exportHref} className={buttonClass('secondary', 'md')} download>
              <Download className="size-4" aria-hidden />
              Export CSV
            </a>
            <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
              New reservation
            </Button>
          </>
        }
      />

      <Panel>
        <div className="grid gap-2.5 border-b border-latte/70 p-3 sm:p-4">
          <div className="grid grid-cols-2 gap-2 md:flex md:items-center">
            <div className="relative col-span-2 md:min-w-0 md:flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
              <Input type="search" placeholder="Search name, phone, email or reference" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" aria-label="Search reservations" />
            </div>
            <Select aria-label="Status" value={f.status} onChange={(e) => setF({ status: e.target.value })} className="md:w-40">
              <option value="">All statuses</option>
              {RESERVATION_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {RESERVATION_STATUS[s].label}
                </option>
              ))}
            </Select>
            <Select aria-label="Sort" value={f.sort || 'upcoming'} onChange={(e) => setF({ sort: e.target.value === 'upcoming' ? null : e.target.value })} className="md:w-44">
              <option value="upcoming">By visit date</option>
              <option value="newest">Newest requests</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-end">
            <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-ink-soft">
              Visit from
              <Input type="date" value={f.from} onChange={(e) => setF({ from: e.target.value })} className="min-w-0 sm:w-40" aria-label="From date" />
            </label>
            <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-ink-soft">
              Visit to
              <Input type="date" value={f.to} min={f.from || undefined} onChange={(e) => setF({ to: e.target.value })} className="min-w-0 sm:w-40" aria-label="To date" />
            </label>
            <label className="col-span-2 flex h-9 items-center gap-2 rounded-md px-1 text-[0.8125rem] font-medium text-ink sm:ml-2">
              <Checkbox checked={f.cancelRequested === 'true'} onChange={(e) => setF({ cancelRequested: e.target.checked ? 'true' : null })} />
              Cancellation requested
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-ink-soft">Quick:</span>
            <QuickChip active={f.from === today && f.to === today} onClick={() => setF({ from: today, to: today })}>
              Today
            </QuickChip>
            <QuickChip active={f.from === today && !f.to} onClick={() => setF({ from: today, to: null })}>
              Upcoming
            </QuickChip>
            <QuickChip active={f.status === 'PENDING'} onClick={() => setF({ status: f.status === 'PENDING' ? null : 'PENDING' })}>
              Needs review
            </QuickChip>
            {filtered && (
              <Button
                size="sm"
                variant="ghost"
                icon={<X className="size-3.5" />}
                onClick={() => {
                  setSearch('');
                  setF({ q: null, status: null, from: null, to: null, cancelRequested: null });
                }}
              >
                Clear filters
              </Button>
            )}
          </div>
        </div>

        {list.isPending ? (
          <SkeletonRows rows={8} />
        ) : list.error ? (
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        ) : !rows.length ? (
          filtered ? (
            <EmptyState icon={Search} title="No reservations match" description="Try widening the dates or clearing filters." />
          ) : (
            <EmptyState icon={CalendarCheck2} title="No reservations yet" description="Requests from the website’s booking form will appear here. You can also add phone or walk-in bookings." action={<Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>New reservation</Button>} />
          )
        ) : (
          <div className={clsx(list.isPlaceholderData && 'opacity-70 transition-opacity')}>
            <div className="hidden md:block">
              <Table minWidth={820}>
                <thead>
                  <tr>
                    <Th>Reference</Th>
                    <Th>Guest</Th>
                    <Th>Visit</Th>
                    <Th className="text-right">Party</Th>
                    <Th>Status</Th>
                    <Th>Received</Th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <Tr key={r.id} interactive selected={r.id === id} onClick={() => open(r.id)}>
                      <Td>
                        <button type="button" onClick={(e) => { e.stopPropagation(); open(r.id); }} className="font-mono text-[0.8125rem] font-semibold text-ink hover:text-caramel-deep">
                          {r.code}
                        </button>
                      </Td>
                      <Td>
                        <p className="font-semibold text-ink">{r.name}</p>
                        <p className="text-xs text-ink-soft tabular-nums">{formatPhone(r.phone)}</p>
                      </Td>
                      <Td className="tabular-nums">
                        <p className={clsx('font-medium', r.date === today ? 'text-caramel-deep' : 'text-ink')}>{r.date === today ? 'Today' : formatDate(r.date)}</p>
                        <p className="text-xs text-ink-soft">{formatTime(r.time)}</p>
                      </Td>
                      <Td className="text-right font-medium tabular-nums">{r.guests}</Td>
                      <Td>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone={RESERVATION_STATUS[r.status].tone}>{RESERVATION_STATUS[r.status].label}</Badge>
                          {r.cancelRequested && (r.status === 'PENDING' || r.status === 'CONFIRMED') && (
                            <Badge tone="red" dot={false}>
                              Cancel requested
                            </Badge>
                          )}
                        </div>
                      </Td>
                      <Td className="text-xs text-ink-soft" title={new Date(r.createdAt).toLocaleString('en-IN')}>
                        {relativeTime(r.createdAt)}
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            </div>
            <ul className="divide-y divide-latte/60 md:hidden">
              {rows.map((r) => (
                <li key={r.id}>
                  <button type="button" onClick={() => open(r.id)} className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-cream/50">
                    <div className="w-14 shrink-0 text-center tabular-nums">
                      <p className="text-[0.6875rem] font-semibold text-ink-soft">{r.date === today ? 'Today' : formatDate(r.date, { month: 'short' })}</p>
                      <p className="text-lg leading-tight font-semibold text-ink">{Number(r.date.slice(8))}</p>
                      <p className="text-xs text-ink-soft">{formatTime(r.time)}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{r.name}</p>
                      <p className="text-xs text-ink-soft">
                        <span className="font-mono">{r.code}</span> · {r.guests} guest{r.guests === 1 ? '' : 's'}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <Badge tone={RESERVATION_STATUS[r.status].tone}>{RESERVATION_STATUS[r.status].label}</Badge>
                        {r.cancelRequested && (r.status === 'PENDING' || r.status === 'CONFIRMED') && (
                          <Badge tone="red" dot={false}>
                            Cancel requested
                          </Badge>
                        )}
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
            <Pagination page={page} pageSize={PAGE_SIZE} total={list.data?.total ?? 0} onPage={(p) => setF({ page: p === 1 ? null : p })} noun="reservations" />
          </div>
        )}
        {list.data && rows.length > 0 && (
          <p className="sr-only" aria-live="polite">
            {num(list.data.total)} reservations
          </p>
        )}
      </Panel>

      <ReservationDrawer id={id} onClose={close} />
      <NewReservationDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(r) => {
          setCreating(false);
          open(r.id);
        }}
      />
    </>
  );
}

function QuickChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={clsx('h-7 rounded-full px-3 text-xs font-semibold transition-colors', active ? 'bg-espresso text-cream' : 'bg-cream text-ink-soft ring-1 ring-latte hover:text-ink')}
    >
      {children}
    </button>
  );
}
