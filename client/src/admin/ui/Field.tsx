import { useId, type ComponentProps, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import clsx from 'clsx';

const control =
  'block w-full rounded-md border border-latte bg-paper text-base text-ink transition-colors placeholder:text-ink-soft/55 hover:border-[#dcc7ad] focus:border-caramel focus:ring-2 focus:ring-caramel/20 focus:outline-none focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-cream/60 disabled:text-ink-soft aria-[invalid=true]:border-nonveg aria-[invalid=true]:focus:ring-nonveg/15 sm:text-sm';

type FieldProps = {
  label?: ReactNode;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  counter?: { value: number; max: number };
  className?: string;
  /** Render-prop receives the generated id + aria attributes for the control. */
  children: (ids: { id: string; 'aria-invalid': boolean | undefined; 'aria-describedby': string | undefined }) => ReactNode;
};

export function Field({ label, hint, error, required, counter, className, children }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  return (
    <div className={clsx('min-w-0', className)}>
      {(label || counter) && (
        <div className="mb-1.5 flex items-baseline justify-between gap-3">
          {label && (
            <label htmlFor={id} className="text-[0.8125rem] font-semibold text-ink">
              {label}
              {required && <span className="ml-0.5 text-nonveg" aria-hidden>*</span>}
            </label>
          )}
          {counter && (
            <span className={clsx('text-xs tabular-nums', counter.value > counter.max ? 'text-nonveg' : 'text-ink-soft/70')}>
              {counter.value}/{counter.max}
            </span>
          )}
        </div>
      )}
      {children({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': [hintId, errId].filter(Boolean).join(' ') || undefined })}
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-xs leading-relaxed text-ink-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} role="alert" className="mt-1.5 text-xs font-medium text-nonveg">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={clsx(control, 'h-10 px-3 sm:h-9', className)} {...props} />;
}

export function Textarea({ className, rows = 4, ...props }: ComponentProps<'textarea'>) {
  return <textarea rows={rows} className={clsx(control, 'px-3 py-2 leading-relaxed', className)} {...props} />;
}

export function Select({ className, children, ...props }: ComponentProps<'select'>) {
  return (
    <div className={clsx('relative', className)}>
      <select className={clsx(control, 'h-10 appearance-none pr-8 pl-3 sm:h-9')} {...props}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
    </div>
  );
}

export function Checkbox({ className, ...props }: Omit<ComponentProps<'input'>, 'type'>) {
  return <input type="checkbox" className={clsx('size-4 shrink-0 cursor-pointer rounded border-latte accent-caramel-deep', className)} {...props} />;
}

/** Small uppercase-free section label used inside forms. */
export function FormSection({ title, description, children, className }: { title: string; description?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={clsx('grid gap-4', className)}>
      <div>
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        {description && <p className="mt-0.5 text-[0.8125rem] leading-relaxed text-ink-soft">{description}</p>}
      </div>
      {children}
    </section>
  );
}
