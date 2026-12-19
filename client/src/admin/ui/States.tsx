import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Lock, RotateCw, TriangleAlert } from 'lucide-react';
import clsx from 'clsx';
import { ApiError } from '@/lib/api';
import { describeError } from '../lib/errors';
import { Button } from './Button';

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={clsx('animate-pulse rounded-md bg-latte/55', className)} />;
}

export function SkeletonRows({ rows = 6, className }: { rows?: number; className?: string }) {
  return (
    <div className={clsx('divide-y divide-latte/60', className)} role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3.5 sm:px-5">
          <Skeleton className="size-9 shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="hidden h-6 w-20 rounded-full sm:block" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action, className }: { icon: LucideIcon; title: string; description?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={clsx('flex flex-col items-center px-6 py-14 text-center', className)}>
      <span className="grid size-11 place-items-center rounded-full border border-latte bg-cream text-caramel-deep">
        <Icon className="size-5" aria-hidden />
      </span>
      <h3 className="mt-4 text-sm font-semibold text-ink">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-[0.8125rem] leading-relaxed text-ink-soft">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  const forbidden = error instanceof ApiError && error.status === 403;
  return (
    <EmptyState
      className={className}
      icon={forbidden ? Lock : TriangleAlert}
      title={forbidden ? 'You don’t have access to this' : 'Couldn’t load this'}
      description={forbidden ? 'Your role does not include this section. Ask a Super Admin if you need access.' : describeError(error)}
      action={
        !forbidden && onRetry ? (
          <Button size="sm" icon={<RotateCw className="size-3.5" />} onClick={onRetry}>
            Try again
          </Button>
        ) : undefined
      }
    />
  );
}

export function Notice({ tone = 'info', title, children, icon: Icon, className, action }: { tone?: 'info' | 'warning' | 'danger'; title?: ReactNode; children?: ReactNode; icon?: LucideIcon; className?: string; action?: ReactNode }) {
  return (
    <div
      className={clsx(
        'flex gap-3 rounded-lg border px-4 py-3 text-[0.8125rem] leading-relaxed',
        tone === 'info' && 'border-latte bg-cream/60 text-ink',
        tone === 'warning' && 'border-[#ecd3a3] bg-[#fdf5e4] text-[#5c3d08]',
        tone === 'danger' && 'border-[#efc9c3] bg-[#fbeeec] text-[#7a221a]',
        className,
      )}
      role={tone === 'info' ? undefined : 'note'}
    >
      {Icon && <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />}
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={clsx(title && 'mt-0.5', 'opacity-90')}>{children}</div>}
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  );
}
