import type { ReactNode } from 'react';
import { Compass, Lock } from 'lucide-react';
import { useCan } from '../lib/auth';
import type { Permission } from '../lib/types';
import { ButtonLink } from '../ui/Button';
import { PageTitle } from '../ui/PageHeader';
import { Panel } from '../ui/Table';
import { EmptyState } from '../ui/States';

export function Forbidden() {
  return (
    <Panel>
      <PageTitle title="No access" />
      <EmptyState
        icon={Lock}
        title="You don’t have access to this page"
        description="Your role does not include this section. If you need it, ask a Super Admin to change your role."
        action={
          <ButtonLink to="/admin/dashboard" size="sm">
            Back to dashboard
          </ButtonLink>
        }
      />
    </Panel>
  );
}

export function NotFoundPanel() {
  return (
    <Panel>
      <PageTitle title="Not found" />
      <EmptyState
        icon={Compass}
        title="This page doesn’t exist"
        description="The link may be out of date. Use the navigation to find what you need."
        action={
          <ButtonLink to="/admin/dashboard" size="sm">
            Go to dashboard
          </ButtonLink>
        }
      />
    </Panel>
  );
}

/** Hides a page from roles without the permission. The API enforces the same rule server-side. */
export function Guard({ perm, children }: { perm: Permission; children: ReactNode }) {
  const can = useCan();
  return can(perm) ? <>{children}</> : <Forbidden />;
}
