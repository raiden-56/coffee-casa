import type { ReactNode } from 'react';
import { PageTitle } from '../../ui/PageHeader';

export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-cream lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <PageTitle title={title} />
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-espresso p-12 text-cream lg:flex">
        <div className="flex items-center gap-3">
          <img src="/logo-160.png" alt="" className="size-10" />
          <p className="text-sm font-semibold">
            Coffee Casa <span className="font-normal text-cream/55">· Admin</span>
          </p>
        </div>
        <div className="max-w-md">
          <p className="font-display text-[2.75rem] leading-[1.05] font-medium text-paper">Brewing happiness, one booking at a time.</p>
          <p className="mt-5 text-sm leading-relaxed text-cream/65">Reservations, menu, gallery and website content for the café in HRBR Layout, Kalyananagar — all in one place.</p>
        </div>
        <p className="text-xs text-cream/40">Authorised staff only. Activity is logged.</p>
      </aside>

      <main className="flex flex-col items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-[380px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <img src="/logo-160.png" alt="" className="size-10" />
            <p className="text-sm font-semibold text-ink">
              Coffee Casa <span className="font-normal text-ink-soft">· Admin</span>
            </p>
          </div>
          <h1 className="font-display text-[2.25rem] leading-tight font-semibold text-ink">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{subtitle}</p>}
          <div className="mt-7">{children}</div>
          {footer && <div className="mt-6 text-sm text-ink-soft">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
