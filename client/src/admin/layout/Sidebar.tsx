import { NavLink } from 'react-router-dom';
import { ExternalLink, KeyRound, LogOut } from 'lucide-react';
import clsx from 'clsx';
import { ROLE_LABEL, useCan } from '../lib/auth';
import { initials, num } from '../lib/format';
import { useDashboard } from '../lib/queries';
import type { Me } from '../lib/types';
import { NAV } from './nav';

type Props = { me: Me; onNavigate?: () => void; onChangePassword: () => void; onSignOut: () => void; signingOut?: boolean };

export function Sidebar({ me, onNavigate, onChangePassword, onSignOut, signingOut }: Props) {
  const can = useCan();
  const showOps = can('dashboard:read') && can('reservations:manage');
  const { data: dash } = useDashboard(showOps);
  const badges = {
    pendingReservations: dash?.reservations?.byStatus.PENDING ?? 0,
    newEnquiries: dash?.enquiries?.byStatus.NEW ?? 0,
  };

  return (
    <div className="flex h-full flex-col bg-espresso text-cream">
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/[0.07] px-5">
        <img src="/logo-160.png" alt="" width={32} height={32} className="size-8 rounded-full bg-cream/10 object-contain" />
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold text-paper">Coffee Casa</p>
          <p className="text-xs text-cream/55">Admin</p>
        </div>
      </div>

      <nav aria-label="Admin" className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        {NAV.map((group) => {
          const items = group.items.filter((i) => !i.perm || can(i.perm));
          if (!items.length) return null;
          return (
            <div key={group.label} className="mb-5 last:mb-0">
              <p className="px-3 pb-1.5 text-[0.6875rem] font-semibold text-cream/40">{group.label}</p>
              <ul className="grid gap-0.5">
                {items.map((item) => {
                  const count = item.badge ? badges[item.badge] : 0;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        onClick={onNavigate}
                        className={({ isActive }) =>
                          clsx(
                            'group relative flex h-9 items-center gap-3 rounded-md px-3 text-[0.8125rem] font-medium transition-colors',
                            isActive ? 'bg-white/[0.08] text-paper' : 'text-cream/70 hover:bg-white/[0.04] hover:text-paper',
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <span aria-hidden className={clsx('absolute top-2 bottom-2 left-0 w-[3px] rounded-r-full bg-caramel transition-opacity', isActive ? 'opacity-100' : 'opacity-0')} />
                            <item.icon className={clsx('size-[17px] shrink-0', isActive ? 'text-caramel' : 'text-cream/50 group-hover:text-cream/80')} aria-hidden />
                            <span className="flex-1 truncate">{item.label}</span>
                            {count > 0 && (
                              <span className="rounded-full bg-caramel/90 px-1.5 py-px text-[0.6875rem] font-semibold text-paper tabular-nums" aria-label={`${count} need attention`}>
                                {num(count)}
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="shrink-0 border-t border-white/[0.07] p-3">
        <a href="/" target="_blank" rel="noreferrer" className="flex h-9 items-center gap-3 rounded-md px-3 text-[0.8125rem] font-medium text-cream/70 transition-colors hover:bg-white/[0.04] hover:text-paper">
          <ExternalLink className="size-[17px] text-cream/50" aria-hidden />
          View website
        </a>
        <div className="mt-2 rounded-lg bg-white/[0.04] p-3">
          <div className="flex items-center gap-3">
            <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-caramel/20 text-xs font-semibold text-latte">
              {initials(me.name)}
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[0.8125rem] font-semibold text-paper">{me.name}</p>
              <p className="truncate text-xs text-cream/55">{ROLE_LABEL[me.role]}</p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            <button type="button" onClick={onChangePassword} className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md text-xs font-semibold text-cream/80 ring-1 ring-white/10 transition-colors hover:bg-white/[0.06] hover:text-paper">
              <KeyRound className="size-3.5" aria-hidden />
              Password
            </button>
            <button type="button" onClick={onSignOut} disabled={signingOut} className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md text-xs font-semibold text-cream/80 ring-1 ring-white/10 transition-colors hover:bg-white/[0.06] hover:text-paper disabled:opacity-50">
              <LogOut className="size-3.5" aria-hidden />
              Sign out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
