import type { ReactNode } from 'react';
import clsx from 'clsx';

export function PageTitle({ title }: { title: string }) {
  return <title>{`${title} · Coffee Casa Admin`}</title>;
}

export function PageHeader({ title, description, actions, className }: { title: string; description?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <header className={clsx('mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
      <PageTitle title={title} />
      <div className="min-w-0">
        <h1 className="font-display text-[2rem] leading-tight font-semibold text-ink sm:text-[2.25rem]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
