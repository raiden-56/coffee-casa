import { useState } from 'react';
import { KeyRound, Lock, TriangleAlert, UsersRound } from 'lucide-react';
import { formatDateTime } from '@/lib/format';
import { ROLE_LABEL, useCan, useMe } from '../../lib/auth';
import { useUrlFilters } from '../../lib/hooks';
import { useSettings } from '../../lib/queries';
import { ChangePasswordDialog } from '../../layout/ChangePasswordDialog';
import { Button, ButtonLink } from '../../ui/Button';
import { PageHeader } from '../../ui/PageHeader';
import { ErrorState, Notice, Skeleton } from '../../ui/States';
import { Panel, PanelHeader } from '../../ui/Table';
import { Tabs } from '../../ui/Tabs';
import { HoursForm } from './HoursForm';
import { ReservationRulesForm } from './ReservationRulesForm';
import { BusinessForm, SocialForm } from './SettingsForms';

const TABS = ['business', 'hours', 'reservations', 'social', 'account'] as const;
type Tab = (typeof TABS)[number];
const LABELS: Record<Tab, string> = { business: 'Business', hours: 'Opening hours', reservations: 'Reservation rules', social: 'Social links', account: 'Your account' };

export default function SettingsPage() {
  const q = useSettings();
  const [f, setF] = useUrlFilters(['tab'] as const);
  const tab: Tab = (TABS as readonly string[]).includes(f.tab) ? (f.tab as Tab) : 'business';
  const canEdit = q.data?.canEdit ?? false;

  return (
    <>
      <PageHeader title="Settings" description="Business details, hours and booking rules used across the website." />
      <Tabs
        className="mb-5"
        label="Settings sections"
        value={tab}
        onChange={(t) => setF({ tab: t === 'business' ? null : t })}
        items={TABS.map((t) => ({ value: t, label: t === 'reservations' && q.data && !q.data.reservations.reviewed ? <span className="inline-flex items-center gap-1.5">{LABELS[t]}<TriangleAlert className="size-3.5 text-[#b7791f]" aria-label="Needs review" /></span> : LABELS[t] }))}
      />
      <div className="max-w-4xl">
        {tab === 'account' ? (
          <AccountPanel />
        ) : q.isPending ? (
          <Panel className="space-y-4 p-6">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </Panel>
        ) : q.error || !q.data ? (
          <Panel>
            <ErrorState error={q.error} onRetry={() => void q.refetch()} />
          </Panel>
        ) : (
          <div className="space-y-4">
            {!canEdit && (
              <Notice icon={Lock} title="View only">
                Your role can see these settings but not change them. Ask an Admin or Super Admin to make changes.
              </Notice>
            )}
            {/* `key` remounts each form after saves elsewhere so defaults stay in sync. */}
            {tab === 'business' && <BusinessForm key={JSON.stringify(q.data.business)} value={q.data.business} canEdit={canEdit} />}
            {tab === 'hours' && <HoursForm key={JSON.stringify(q.data.hours)} value={q.data.hours} canEdit={canEdit} />}
            {tab === 'reservations' && <ReservationRulesForm key={JSON.stringify(q.data.reservations)} value={q.data.reservations} canEdit={canEdit} hoursPublished={q.data.hours.published} />}
            {tab === 'social' && <SocialForm key={JSON.stringify(q.data.social)} value={q.data.social} canEdit={canEdit} />}
          </div>
        )}
      </div>
    </>
  );
}

function AccountPanel() {
  const { data: me } = useMe();
  const can = useCan();
  const [pw, setPw] = useState(false);
  if (!me) return null;
  return (
    <div className="space-y-4">
      <Panel>
        <PanelHeader title="Your account" />
        <dl className="grid gap-4 px-4 py-5 sm:grid-cols-2 sm:px-6">
          <div>
            <dt className="text-xs text-ink-soft">Name</dt>
            <dd className="mt-0.5 text-sm font-semibold text-ink">{me.name}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-soft">Email</dt>
            <dd className="mt-0.5 text-sm font-semibold text-ink">{me.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-soft">Role</dt>
            <dd className="mt-0.5 text-sm font-semibold text-ink">{ROLE_LABEL[me.role]}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-soft">Last sign-in</dt>
            <dd className="mt-0.5 text-sm font-semibold text-ink">{me.lastLoginAt ? formatDateTime(me.lastLoginAt) : '—'}</dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-2 border-t border-latte/70 px-4 py-3 sm:px-6">
          <Button icon={<KeyRound className="size-4" />} onClick={() => setPw(true)}>
            Change password
          </Button>
          {can('users:manage') && (
            <ButtonLink to="/admin/users" icon={<UsersRound className="size-4" />}>
              Manage users
            </ButtonLink>
          )}
        </div>
      </Panel>
      <ChangePasswordDialog open={pw} onClose={() => setPw(false)} />
    </div>
  );
}
