import type { ComponentProps, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import clsx from 'clsx';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent';
type Size = 'sm' | 'md' | 'icon' | 'icon-sm';

const base =
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-md font-semibold whitespace-nowrap transition-colors select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-caramel disabled:pointer-events-none disabled:opacity-50';

const variants: Record<Variant, string> = {
  primary: 'bg-espresso text-cream hover:bg-roast',
  accent: 'bg-caramel-deep text-paper hover:bg-[#84501f]',
  secondary: 'border border-latte bg-paper text-ink hover:border-[#d9c3a8] hover:bg-cream/70',
  ghost: 'text-ink-soft hover:bg-cream hover:text-ink',
  danger: 'bg-nonveg text-paper hover:bg-[#8a2922]',
};
const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-[0.8125rem]',
  md: 'h-10 px-4 text-sm sm:h-9',
  icon: 'size-10 sm:size-9',
  'icon-sm': 'size-8',
};

export function buttonClass(variant: Variant = 'secondary', size: Size = 'md', className?: string) {
  return clsx(base, variants[variant], sizes[size], className);
}

type Common = { variant?: Variant; size?: Size; icon?: ReactNode; loading?: boolean };

export function Button({ variant = 'secondary', size = 'md', icon, loading, className, children, disabled, type = 'button', ...props }: ComponentProps<'button'> & Common) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

export function ButtonLink({ variant = 'secondary', size = 'md', icon, className, children, ...props }: LinkProps & Omit<Common, 'loading'>) {
  return (
    <Link className={buttonClass(variant, size, className)} {...props}>
      {icon}
      {children}
    </Link>
  );
}

export function IconButton({ label, variant = 'ghost', size = 'icon-sm', children, ...props }: ComponentProps<'button'> & { label: string; variant?: Variant; size?: Size }) {
  return (
    <Button variant={variant} size={size} aria-label={label} title={label} {...props}>
      {children}
    </Button>
  );
}
