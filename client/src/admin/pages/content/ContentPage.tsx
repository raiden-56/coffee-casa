import { useEffect, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleAlert, ExternalLink, RotateCcw } from 'lucide-react';
import clsx from 'clsx';
import { api, ApiError } from '@/lib/api';
import type { SiteContent } from '@/lib/types';
import { describeError } from '../../lib/errors';
import { useUrlFilters } from '../../lib/hooks';
import { keys } from '../../lib/queries';
import { Button, buttonClass } from '../../ui/Button';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { PageHeader } from '../../ui/PageHeader';
import { ErrorState, Notice, Skeleton } from '../../ui/States';
import { Panel } from '../../ui/Table';
import { Tabs } from '../../ui/Tabs';
import { useToast } from '../../ui/Toast';
import { fromForm, SECTION_ORDER, SECTIONS, toForm, type ContentKey } from './sections';

export default function ContentPage() {
  const q = useQuery({ queryKey: keys.content, queryFn: () => api<SiteContent>('/admin/content') });
  const [f, setF] = useUrlFilters(['section'] as const);
  const active: ContentKey = (SECTION_ORDER as string[]).includes(f.section) ? (f.section as ContentKey) : 'hero';
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState<ContentKey | null>(null);

  const select = (k: ContentKey) => {
    if (k === active) return;
    if (dirty) setPending(k);
    else setF({ section: k === 'hero' ? null : k });
  };

  return (
    <>
      <PageHeader title="Page content" description="Words and images on the public website. Saved changes appear on the site within a minute." />

      {/* Section switcher: tabs on small screens, side list on large */}
      <Tabs className="mb-4 lg:hidden" label="Content sections" value={active} onChange={select} items={SECTION_ORDER.map((k) => ({ value: k, label: SECTIONS[k].title }))} />

      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Content sections" className="hidden lg:block">
          <ul className="sticky top-6 grid gap-0.5">
            {SECTION_ORDER.map((k) => (
              <li key={k}>
                <button
                  type="button"
                  onClick={() => select(k)}
                  aria-current={k === active ? 'page' : undefined}
                  className={clsx('flex h-9 w-full items-center rounded-md px-3 text-left text-[0.8125rem] font-medium transition-colors', k === active ? 'bg-paper font-semibold text-ink ring-1 ring-latte' : 'text-ink-soft hover:bg-paper/60 hover:text-ink')}
                >
                  {SECTIONS[k].title}
                  {k === active && dirty && <span className="ml-auto size-1.5 rounded-full bg-caramel" aria-label="Unsaved changes" />}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0">
          {q.isPending ? (
            <Panel className="space-y-4 p-5">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
              <Skeleton className="h-28" />
            </Panel>
          ) : q.error || !q.data ? (
            <Panel>
              <ErrorState error={q.error} onRetry={() => void q.refetch()} />
            </Panel>
          ) : (
            <SectionEditor key={active} sectionKey={active} value={q.data[active]} onDirtyChange={setDirty} />
          )}
        </div>
      </div>

      <ConfirmDialog
        open={pending !== null}
        onClose={() => setPending(null)}
        onConfirm={() => {
          if (pending) setF({ section: pending === 'hero' ? null : pending });
          setDirty(false);
          setPending(null);
        }}
        title="Discard unsaved changes?"
        description={`Your edits to “${SECTIONS[active].title}” haven’t been saved.`}
        confirmLabel="Discard changes"
      />
    </>
  );
}

function SectionEditor({ sectionKey, value, onDirtyChange }: { sectionKey: ContentKey; value: SiteContent[ContentKey]; onDirtyChange: (d: boolean) => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const meta = SECTIONS[sectionKey];
  const form = useForm<Record<string, unknown>>({ defaultValues: toForm(sectionKey, value) });
  const { isDirty } = form.formState;
  useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  // Warn before leaving the page with unsaved edits.
  useEffect(() => {
    if (!isDirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [isDirty]);

  const save = useMutation({
    mutationFn: (values: Record<string, unknown>) => api<SiteContent[ContentKey]>(`/admin/content/${sectionKey}`, { method: 'PUT', body: fromForm(sectionKey, values) }),
    onSuccess: (saved) => {
      qc.setQueryData<SiteContent>(keys.content, (prev) => (prev ? { ...prev, [sectionKey]: saved } : prev));
      form.reset(toForm(sectionKey, saved));
      toast.success(`${meta.title} saved`, 'The website will show the new content shortly.');
    },
    onError: (e) => toast.error('Could not save', describeError(e)),
  });

  const fieldErrors = save.error instanceof ApiError && save.error.fields ? Object.entries(save.error.fields).filter(([, v]) => v?.length) : [];

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit((v) => save.mutate(v))} noValidate>
        <Panel>
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-latte/70 px-4 py-4 sm:px-6">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-ink">{meta.title}</h2>
              <p className="mt-0.5 text-[0.8125rem] text-ink-soft">{meta.description}</p>
            </div>
            <a href={meta.path} target="_blank" rel="noreferrer" className={buttonClass('secondary', 'sm')}>
              <ExternalLink className="size-3.5" aria-hidden />
              View on site
            </a>
          </div>
          <div className="grid gap-5 px-4 py-5 sm:px-6">
            {fieldErrors.length > 0 && (
              <Notice tone="danger" icon={CircleAlert} title="The server rejected some fields">
                <ul className="list-disc pl-4">
                  {fieldErrors.map(([k, v]) => (
                    <li key={k}>
                      <span className="font-semibold">{k}</span>: {v![0]}
                    </li>
                  ))}
                </ul>
              </Notice>
            )}
            {meta.render()}
          </div>
          <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2 rounded-b-[10px] border-t border-latte/70 bg-paper/95 px-4 py-3 backdrop-blur-sm sm:px-6">
            {isDirty && <p className="mr-auto text-xs font-medium text-[#80520a]">Unsaved changes</p>}
            <Button variant="ghost" icon={<RotateCcw className="size-3.5" />} onClick={() => form.reset()} disabled={!isDirty || save.isPending}>
              Discard
            </Button>
            <Button type="submit" variant="primary" loading={save.isPending} disabled={!isDirty}>
              Save {meta.title.toLowerCase()}
            </Button>
          </div>
        </Panel>
      </form>
    </FormProvider>
  );
}
