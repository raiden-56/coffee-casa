import type { ComponentProps, ReactNode } from 'react';
import clsx from 'clsx';

export function Panel({ className, children, ...props }: ComponentProps<'div'>) {
  return (
    <div className={clsx('rounded-[10px] border border-latte bg-paper', className)} {...props}>
      {children}
    </div>
  );
}

export function PanelHeader({ title, description, actions, className }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <div className={clsx('flex flex-wrap items-start justify-between gap-3 border-b border-latte/70 px-4 py-3.5 sm:px-5', className)}>
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-[0.8125rem] text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Horizontal-scrolling table shell. */
export function Table({ className, children, minWidth = 720, ...props }: ComponentProps<'table'> & { minWidth?: number }) {
  return (
    <div className="relative overflow-x-auto">
      <table className={clsx('w-full border-collapse text-left text-sm', className)} style={{ minWidth }} {...props}>
        {children}
      </table>
    </div>
  );
}

export function Th({ className, children, ...props }: ComponentProps<'th'>) {
  return (
    <th scope="col" className={clsx('h-10 border-b border-latte bg-cream/45 px-3 text-xs font-semibold whitespace-nowrap text-ink-soft first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5', className)} {...props}>
      {children}
    </th>
  );
}

export function Td({ className, children, ...props }: ComponentProps<'td'>) {
  return (
    <td className={clsx('border-b border-latte/60 px-3 py-2.5 align-middle first:pl-4 last:pr-4 sm:first:pl-5 sm:last:pr-5', className)} {...props}>
      {children}
    </td>
  );
}

export function Tr({ className, children, interactive, selected, ...props }: ComponentProps<'tr'> & { interactive?: boolean; selected?: boolean }) {
  return (
    <tr className={clsx('transition-colors [&:last-child>td]:border-b-0', interactive && 'cursor-pointer hover:bg-cream/50', selected && 'bg-[#fbf3e8]', className)} {...props}>
      {children}
    </tr>
  );
}
