import clsx from 'clsx';
import type { Dietary } from '@/lib/types';
import { DIETARY_LABEL } from '@/lib/format';

/** Indian food-labelling style mark: square outline with a dot (veg/egg) or triangle (non-veg). */
export function DietaryMark({ type, className, withLabel }: { type: Dietary; className?: string; withLabel?: boolean }) {
  const color = type === 'VEG' ? 'var(--color-veg)' : type === 'NON_VEG' ? 'var(--color-nonveg)' : 'var(--color-egg)';
  return (
    <span className={clsx('inline-flex items-center gap-1.5', className)}>
      <svg viewBox="0 0 16 16" width="14" height="14" role="img" aria-label={DIETARY_LABEL[type]} className="shrink-0">
        <rect x="1" y="1" width="14" height="14" rx="2" fill="none" stroke={color} strokeWidth="1.5" />
        {type === 'NON_VEG' ? <path d="M8 4.2 11.8 11H4.2Z" fill={color} /> : <circle cx="8" cy="8" r="3.4" fill={color} />}
      </svg>
      {withLabel && <span className="text-xs font-semibold" style={{ color }}>{DIETARY_LABEL[type]}</span>}
    </span>
  );
}
