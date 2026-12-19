import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, KeyRound, Minus, Pencil, Plus, Trash2, UsersRound } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { PERMISSION_LABEL, ROLE_LABEL, useMe } from '../../lib/auth';
import { describeError } from '../../lib/errors';
import { initials, relativeTime } from '../../lib/format';
import { keys } from '../../lib/queries';
import type { AdminUser, Permission, Role, UsersResponse } from '../../lib/types';
import { Badge } from '../../ui/Badge';
import { Button, IconButton } from '../../ui/Button';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { PageHeader } from '../../ui/PageHeader';
import { EmptyState, ErrorState, SkeletonRows } from '../../ui/States';
import { Panel, PanelHeader, Table, Td, Th, Tr } from '../../ui/Table';
import { useToast } from '../../ui/Toast';
import { ResetPasswordDialog, UserDialog } from './UserDialogs';

const ROLE_TONE = { SUPER_ADMIN: 'brown', ADMIN: 'olive', CONTENT_MANAGER: 'neutral' } as const;
const ROLES: Role[] = ['SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER'];

export default function UsersPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const { data: me } = useMe();
  const q = useQuery({ queryKey: keys.users, queryFn: () => api<UsersResponse>('/admin/users') });
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [resetting, setResetting] = useState<AdminUser | null>(null);
  const [deleting, setDeleting] = useState<AdminUser | null>(null);

  const del = useMutation({
    mutationFn: (id: string) => api(`/admin/users/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success('User deleted', deleting?.email);
      setDeleting(null);
      void qc.invalidateQueries({ queryKey: keys.users });
    },
    onError: (e) => {
      setDeleting(null);
      toast.error('Could not delete user', describeError(e));
    },
  });

  const users = q.data?.users ?? [];
  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  return (
    <>
      <PageHeader
        title="Users"
        description="People who can sign in to this admin. Every change they make is recorded in the activity log."
        actions={
          <Button variant="primary" icon={<Plus className="size-4" />} onClick={openNew}>
            Add user
          </Button>
        }
      />

      <Panel>
        {q.isPending ? (
          <SkeletonRows rows={4} />
        ) : q.error ? (
          <ErrorState error={q.error} onRetry={() => void q.refetch()} />
        ) : !users.length ? (
          <EmptyState icon={UsersRound} title="No users" />
        ) : (
          <Table minWidth={760}>
            <thead>
              <tr>
                <Th>User</Th>
                <Th>Role</Th>
                <Th>Status</Th>
                <Th>Last sign-in</Th>
                <Th>Added</Th>
                <Th className="text-right">
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const self = u.id === me?.id;
                return (
                  <Tr key={u.id}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-cream text-xs font-semibold text-ink-soft ring-1 ring-latte">
                          {initials(u.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">
                            {u.name} {self && <span className="ml-1 text-xs font-normal text-ink-soft">(you)</span>}
                          </p>
                          <p className="text-xs text-ink-soft">{u.email}</p>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <Badge tone={ROLE_TONE[u.role]} dot={false}>
                        {ROLE_LABEL[u.role]}
                      </Badge>
                    </Td>
                    <Td>{u.active ? <Badge tone="green">Active</Badge> : <Badge tone="stone">Deactivated</Badge>}</Td>
                    <Td className="text-xs text-ink-soft" title={u.lastLoginAt ? formatDateTime(u.lastLoginAt) : undefined}>
                      {u.lastLoginAt ? relativeTime(u.lastLoginAt) : 'Never'}
                    </Td>
                    <Td className="text-xs text-ink-soft">{new Date(u.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</Td>
                    <Td className="text-right whitespace-nowrap">
                      <IconButton label={`Edit ${u.name}`} onClick={() => { setEditing(u); setDialogOpen(true); }}>
                        <Pencil className="size-4" />
                      </IconButton>
                      {!self && (
                        <IconButton label={`Reset password for ${u.name}`} onClick={() => setResetting(u)}>
                          <KeyRound className="size-4" />
                        </IconButton>
                      )}
                      {!self && (
                        <IconButton label={`Delete ${u.name}`} onClick={() => setDeleting(u)} className="hover:text-nonveg">
                          <Trash2 className="size-4" />
                        </IconButton>
                      )}
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Panel>

      {q.data && (
        <Panel className="mt-6">
          <PanelHeader title="What each role can do" description="Permissions are enforced by the server on every request." />
          <Table minWidth={560}>
            <thead>
              <tr>
                <Th>Permission</Th>
                {ROLES.map((r) => (
                  <Th key={r} className="text-center">
                    {ROLE_LABEL[r]}
                  </Th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(Object.keys(PERMISSION_LABEL) as Permission[]).map((p) => (
                <Tr key={p}>
                  <Td className="text-ink">{PERMISSION_LABEL[p]}</Td>
                  {ROLES.map((r) => {
                    const has = q.data.rolePermissions[r]?.includes(p);
                    return (
                      <Td key={r} className="text-center">
                        {has ? <Check className="mx-auto size-4 text-veg" aria-label="Allowed" /> : <Minus className="mx-auto size-4 text-ink-soft/40" aria-label="Not allowed" />}
                      </Td>
                    );
                  })}
                </Tr>
              ))}
            </tbody>
          </Table>
        </Panel>
      )}

      <UserDialog open={dialogOpen} onClose={() => setDialogOpen(false)} user={editing} isSelf={Boolean(editing && editing.id === me?.id)} />
      <ResetPasswordDialog user={resetting} onClose={() => setResetting(null)} />
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && del.mutate(deleting.id)}
        loading={del.isPending}
        title={`Delete ${deleting?.name ?? ''}?`}
        description="They will lose access immediately and this can’t be undone. Their past activity stays in the log. To pause access instead, deactivate them."
        confirmLabel="Delete user"
      />
    </>
  );
}
