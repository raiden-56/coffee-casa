import { useId, type ReactNode } from 'react';
import clsx from 'clsx';

type Props = {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  /** Accessible name when no visible label is rendered. */
  ariaLabel?: string;
  size?: 'sm' | 'md';
  className?: string;
};

export function Switch({ checked, onChange, label, description, disabled, ariaLabel, size = 'md', className }: Props) {
  const id = useId();
  const btn = (
    <button
      type="button"
      role="switch"
      id={id}
      aria-checked={checked}
      aria-label={label ? undefined : ariaLabel}
      aria-describedby={description ? `${id}-d` : undefined}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={clsx(
        'relative inline-flex shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-caramel disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'h-5 w-9' : 'h-6 w-11',
        checked ? 'bg-caramel-deep' : 'bg-[#d8c8b5]',
      )}
    >
      <span
        aria-hidden
        className={clsx(
          'inline-block rounded-full bg-paper shadow-[0_1px_2px_rgba(43,24,18,0.25)] transition-transform',
          size === 'sm' ? 'size-4' : 'size-5',
          checked ? (size === 'sm' ? 'translate-x-[18px]' : 'translate-x-[22px]') : 'translate-x-0.5',
        )}
      />
    </button>
  );
  if (!label) return <span className={className}>{btn}</span>;
  return (
    <div className={clsx('flex items-start justify-between gap-4', className)}>
      <div className="min-w-0">
        <label htmlFor={id} className="cursor-pointer text-sm font-semibold text-ink">
          {label}
        </label>
        {description && (
          <p id={`${id}-d`} className="mt-0.5 text-[0.8125rem] leading-relaxed text-ink-soft">
            {description}
          </p>
        )}
      </div>
      {btn}
    </div>
  );
}
