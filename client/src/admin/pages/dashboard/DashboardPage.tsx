import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { ArrowRight, CalendarCheck2, CalendarClock, CalendarX2, Clock3, History, Hourglass, Images, Inbox, Star, UtensilsCrossed } from 'lucide-react';
import clsx from 'clsx';
import { formatDate, formatTime } from '@/lib/format';
import { useMe } from '../../lib/auth';
import { actionLabel, activitySubject, cafeToday, initials, num, relativeTime, RESERVATION_STATUS, RESERVATION_STATUSES } from '../../lib/format';
import { useDashboard } from '../../lib/queries';
import type { ActivityLog, Dashboard, Reservation } from '../../lib/types';
import { Badge } from '../../ui/Badge';
import { PageHeader } from '../../ui/PageHeader';
import { EmptyState, ErrorState, Notice, Skeleton } from '../../ui/States';
import { Panel, PanelHeader } from '../../ui/Table';
import { CategoryChart, TrendChart } from './Charts';

function greeting() {
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: 'numeric', hour12: false }).format(new Date()));
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function StatCard({ label, value, sub, icon: Icon, to, emphasis }: { label: string; value: ReactNode; sub?: ReactNode; icon: LucideIcon; to?: string; emphasis?: boolean }) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[0.8125rem] font-medium text-ink-soft">{label}</p>
        <Icon className={clsx('size-4', emphasis ? 'text-caramel-deep' : 'text-ink-soft/60')} aria-hidden />
      </div>
      <p className="mt-2 text-[1.75rem] leading-none font-semibold text-ink tabular-nums">{value}</p>
      {sub && <p className="mt-2 text-xs text-ink-soft">{sub}</p>}
    </>
  );
  const cls = clsx('block rounded-[10px] border bg-paper p-4 transition-colors sm:p-5', emphasis ? 'border-[#e3c9a6]' : 'border-latte', to && 'hover:border-[#d9c0a0] hover:bg-[#fffaf3]');
  return to ? (
    <Link to={to} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading dashboard">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-[118px] rounded-[10px]" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Skeleton className="h-96 rounded-[10px] xl:col-span-2" />
        <Skeleton className="h-96 rounded-[10px]" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { data: me } = useMe();
  const { data, isPending, error, refetch } = useDashboard();
  const today = data?.reservations?.today_date ?? cafeToday();

  return (
    <>
      <PageHeader title="Dashboard" description={`${greeting()}, ${me?.name.split(' ')[0] ?? ''}. ${formatDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}.`} />
      {isPending ? (
        <DashboardSkeleton />
      ) : error || !data ? (
        <Panel>
          <ErrorState error={error} onRetry={() => void refetch()} />
        </Panel>
      ) : (
        <DashboardBody data={data} />
      )}
    </>
  );
}

function DashboardBody({ data }: { data: Dashboard }) {
  const r = data.reservations;
  const e = data.enquiries;
  return (
    <div className="space-y-6">
      {r && r.cancelRequests > 0 && (
        <Notice
          tone="warning"
          icon={CalendarX2}
          title={`${r.cancelRequests} guest${r.cancelRequests === 1 ? ' has' : 's have'} asked to cancel`}
          action={
            <Link to="/admin/reservations?cancelRequested=true" className="text-[0.8125rem] font-semibold underline underline-offset-2">
              Review
            </Link>
          }
        >
          Confirm the cancellation so the table is released for other guests.
        </Notice>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {r && (
          <>
            <StatCard label="Today" icon={CalendarClock} value={num(r.today)} sub={`${num(r.guestsToday)} guest${r.guestsToday === 1 ? '' : 's'} expected`} to={`/admin/reservations?from=${r.today_date}&to=${r.today_date}`} emphasis={r.today > 0} />
            <StatCard label="Pending review" icon={Hourglass} value={num(r.byStatus.PENDING)} sub="Awaiting confirm or reject" to="/admin/reservations?status=PENDING" emphasis={r.byStatus.PENDING > 0} />
            <StatCard label="Upcoming" icon={CalendarCheck2} value={num(r.upcoming)} sub="Pending + confirmed from today" to={`/admin/reservations?from=${r.today_date}`} />
            <StatCard label="Cancellation requests" icon={CalendarX2} value={num(r.cancelRequests)} sub="Requested by guests" to="/admin/reservations?cancelRequested=true" emphasis={r.cancelRequests > 0} />
            <StatCard label="All reservations" icon={Clock3} value={num(r.total)} sub={`${num(r.byStatus.CONFIRMED)} confirmed · ${num(r.byStatus.COMPLETED)} completed`} to="/admin/reservations?sort=newest" />
          </>
        )}
        {e && <StatCard label="New enquiries" icon={Inbox} value={num(e.byStatus.NEW)} sub={`${num(e.byStatus.IN_PROGRESS)} in progress · ${num(e.total)} total`} to="/admin/enquiries?status=NEW" emphasis={e.byStatus.NEW > 0} />}
        <StatCard label="Menu items" icon={UtensilsCrossed} value={num(data.menu.active)} sub={`Available, of ${num(data.menu.total)} total`} to="/admin/menu" />
        <StatCard label="Featured" icon={Star} value={num(data.menu.featured)} sub="Highlighted on the website" to="/admin/menu?status=featured" />
        {!r && <StatCard label="Gallery" icon={Images} value={num(data.gallery.published)} sub="Published photos" to="/admin/gallery" />}
      </div>

      {!r && <Notice>Reservations and enquiries are handled by Admins. Your dashboard shows the menu, gallery and your own recent changes.</Notice>}

      {r && (
        <div className="grid gap-4 xl:grid-cols-3">
          <Panel className="xl:col-span-2">
            <PanelHeader title="Reservations by date" description="Two weeks back and two weeks ahead, by booking date" />
            <TrendChart data={r.trend} today={r.today_date} />
          </Panel>
          <Panel>
            <PanelHeader title="By status" description={`${num(r.total)} reservations in total`} />
            <StatusBreakdown byStatus={r.byStatus} total={r.total} />
          </Panel>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        {r && (
          <Panel>
            <PanelHeader
              title="Latest requests"
              actions={
                <Link to="/admin/reservations?sort=newest" className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-caramel-deep hover:underline">
                  View all <ArrowRight className="size-3.5" aria-hidden />
                </Link>
              }
            />
            <RecentReservations rows={r.recent} />
          </Panel>
        )}
        <Panel className={clsx(!r && 'xl:col-span-2')}>
          <PanelHeader title={r ? 'Recent activity' : 'Your recent activity'} />
          <RecentActivity rows={data.recentActivity} />
        </Panel>
        <Panel className="xl:col-span-2">
          <PanelHeader
            title="Menu by category"
            description={`${num(data.menu.total)} items across ${data.menu.byCategory.length} categories`}
            actions={
              <Link to="/admin/categories" className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-caramel-deep hover:underline">
                Manage <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            }
          />
          <CategoryChart data={data.menu.byCategory} />
        </Panel>
      </div>
    </div>
  );
}

function StatusBreakdown({ byStatus, total }: { byStatus: Record<string, number>; total: number }) {
  return (
    <ul className="divide-y divide-latte/60">
      {RESERVATION_STATUSES.map((s) => {
        const n = byStatus[s] ?? 0;
        const pct = total ? Math.round((n / total) * 100) : 0;
        return (
          <li key={s}>
            <Link to={`/admin/reservations?status=${s}`} className="block px-4 py-3 transition-colors hover:bg-cream/50 sm:px-5">
              <div className="flex items-center justify-between gap-3">
                <Badge tone={RESERVATION_STATUS[s].tone}>{RESERVATION_STATUS[s].label}</Badge>
                <span className="text-sm font-semibold text-ink tabular-nums">
                  {num(n)} <span className="ml-1 text-xs font-normal text-ink-soft">{pct}%</span>
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream" aria-hidden>
                <div className="h-full rounded-full bg-caramel-deep" style={{ width: `${pct}%` }} />
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function RecentReservations({ rows }: { rows: Reservation[] }) {
  if (!rows.length) return <EmptyState icon={CalendarCheck2} title="No reservations yet" description="Bookings made on the website or added here will show up as they arrive." />;
  return (
    <ul className="divide-y divide-latte/60">
      {rows.map((r) => (
        <li key={r.id}>
          <Link to={`/admin/reservations/${r.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-cream/50 sm:px-5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">
                {r.name} <span className="ml-1 font-mono text-xs font-normal text-ink-soft">{r.code}</span>
              </p>
              <p className="mt-0.5 text-xs text-ink-soft tabular-nums">
                {formatDate(r.date)} · {formatTime(r.time)} · {r.guests} guest{r.guests === 1 ? '' : 's'}
              </p>
            </div>
            {r.cancelRequested && ['PENDING', 'CONFIRMED'].includes(r.status) && (
              <Badge tone="red" dot={false}>
                Cancel req.
              </Badge>
            )}
            <Badge tone={RESERVATION_STATUS[r.status].tone}>{RESERVATION_STATUS[r.status].label}</Badge>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function RecentActivity({ rows }: { rows: ActivityLog[] }) {
  if (!rows.length) return <EmptyState icon={History} title="Nothing yet" description="Changes made in the admin will be listed here." />;
  return (
    <ul className="divide-y divide-latte/60">
      {rows.map((a) => {
        const subject = activitySubject(a.details, a.entityId);
        return (
          <li key={a.id} className="flex items-start gap-3 px-4 py-3 sm:px-5">
            <span aria-hidden className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-cream text-[0.6875rem] font-semibold text-ink-soft ring-1 ring-latte">
              {initials(a.userName ?? '?') || '?'}
            </span>
            <div className="min-w-0 flex-1 text-[0.8125rem] leading-snug">
              <p className="text-ink">
                <span className="font-semibold">{a.userName ?? 'System'}</span> <span className="text-ink-soft">{actionLabel(a.action).toLowerCase()}</span>
                {subject && <span className="font-medium"> · {subject}</span>}
              </p>
              <p className="mt-0.5 text-xs text-ink-soft" title={new Date(a.createdAt).toLocaleString('en-IN')}>
                {relativeTime(a.createdAt)}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
