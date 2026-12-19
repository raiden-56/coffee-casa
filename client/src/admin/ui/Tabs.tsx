import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import clsx from 'clsx';

export type TabItem<T extends string> = { value: T; label: ReactNode; count?: number };

/** Accessible tab list (arrow keys move between tabs). Panels are rendered by the caller with `tabPanelProps`. */
export function Tabs<T extends string>({ items, value, onChange, label, className }: { items: TabItem<T>[]; value: T; onChange: (v: T) => void; label: string; className?: string }) {
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    let next = -1;
    if (e.key === 'ArrowRight') next = (i + 1) % items.length;
    if (e.key === 'ArrowLeft') next = (i - 1 + items.length) % items.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = items.length - 1;
    if (next < 0) return;
    e.preventDefault();
    onChange(items[next]!.value);
    refs.current[next]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className={clsx('-mx-1 flex gap-1 overflow-x-auto border-b border-latte px-1', className)}>
      {items.map((t, i) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            role="tab"
            type="button"
            id={`${id}-${t.value}`}
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={clsx(
              'relative -mb-px inline-flex h-10 shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-offset-[-2px]',
              active ? 'border-caramel-deep text-ink' : 'border-transparent text-ink-soft hover:text-ink',
            )}
          >
            {t.label}
            {t.count !== undefined && <span className={clsx('rounded-full px-1.5 text-xs tabular-nums', active ? 'bg-cream text-ink' : 'bg-cream/70 text-ink-soft')}>{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Compact segmented control for filters (e.g. dietary, status). */
export function Segmented<T extends string>({ items, value, onChange, label, className }: { items: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; label: string; className?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={clsx('inline-flex rounded-md border border-latte bg-cream/60 p-0.5', className)}>
      {items.map((it) => {
        const active = it.value === value;
        return (
          <button
            key={it.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(it.value)}
            className={clsx(
              'inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[5px] px-3 text-[0.8125rem] font-semibold whitespace-nowrap transition-colors sm:h-7',
              active ? 'bg-paper text-ink shadow-[0_1px_2px_rgba(43,24,18,0.12)] ring-1 ring-caramel' : 'text-ink-soft hover:text-ink',
            )}
          >
            {it.label}
          </button>
        );
      })}
    </div>
  );
}
