import { Controller, useForm, useWatch } from 'react-hook-form';
import { Copy, Eye, EyeOff } from 'lucide-react';
import { WEEKDAYS } from '@/lib/format';
import type { Hours } from '@/lib/types';
import { Button } from '../../ui/Button';
import { Field, FormSection, Input } from '../../ui/Field';
import { Notice } from '../../ui/States';
import { Switch } from '../../ui/Switch';
import { SettingsFrame } from './SettingsForms';
import { useSaveSetting } from './useSaveSetting';

type DayForm = { closed: boolean; open: string; close: string };
type Values = { published: boolean; note: string; days: DayForm[] };

const toForm = (h: Hours): Values => ({
  published: h.published,
  note: h.note,
  days: Array.from({ length: 7 }, (_, i) => ({ closed: h.days[i]?.closed ?? false, open: h.days[i]?.open ?? '', close: h.days[i]?.close ?? '' })),
});
const fromForm = (v: Values): Hours => ({
  published: v.published,
  note: v.note.trim(),
  days: v.days.map((d) => ({ closed: d.closed, open: d.closed || !d.open ? null : d.open, close: d.closed || !d.close ? null : d.close })),
});

// Monday first, matching how the week reads on the site. Index 0 = Sunday on the server.
const ORDER = [1, 2, 3, 4, 5, 6, 0];

export function HoursForm({ value, canEdit }: { value: Hours; canEdit: boolean }) {
  const { register, control, handleSubmit, reset, setError, setValue, getValues, formState } = useForm<Values>({ defaultValues: toForm(value) });
  const days = useWatch({ control, name: 'days' });
  const published = useWatch({ control, name: 'published' });
  const note = useWatch({ control, name: 'note' }) ?? '';
  const save = useSaveSetting('hours', setError, (v) => reset(toForm(v)));

  const copyMonday = () => {
    const mon = getValues('days.1');
    for (const i of ORDER) if (i !== 1) setValue(`days.${i}`, { ...mon }, { shouldDirty: true });
  };

  const validateDay = (i: number) => (v: string) => {
    const d = getValues(`days.${i}`);
    if (d.closed) return true;
    if (!v) return getValues('published') ? 'Required when open' : true;
    if (d.open && d.close && d.close <= d.open) return 'Must be after opening';
    return true;
  };

  return (
    <form id="settings-hours" noValidate onSubmit={handleSubmit((v) => save.mutate(fromForm(v)))}>
      <SettingsFrame formId="settings-hours" canEdit={canEdit} dirty={formState.isDirty} saving={save.isPending} onReset={() => reset()}>
        <Notice icon={published ? Eye : EyeOff} tone={published ? 'info' : 'warning'} title={published ? 'Hours are published' : 'Hours are not published yet'}>
          {published
            ? 'Opening hours are shown on the website and in search results. If “Use business hours” is on in Reservation rules, bookings follow them too.'
            : 'Hours stay hidden on the public site until you confirm them and switch on “Publish hours” below. Until then, reservations use the seating window in Reservation rules.'}
        </Notice>
        <Controller control={control} name="published" render={({ field }) => <Switch label="Publish hours" description="Show these hours on the website and in structured data for search engines." checked={field.value} onChange={field.onChange} />} />

        <FormSection title="Weekly hours" description="Times are in café local time (IST), 24-hour.">
          <div className="overflow-hidden rounded-lg border border-latte">
            {ORDER.map((i) => {
              const d = days?.[i];
              const errs = formState.errors.days?.[i];
              return (
                <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-2 border-b border-latte/70 px-4 py-3 last:border-b-0 sm:grid-cols-[8rem_7rem_minmax(0,1fr)]">
                  <p className="pt-2 text-sm font-semibold text-ink">{WEEKDAYS[i]}</p>
                  <Controller
                    control={control}
                    name={`days.${i}.closed`}
                    render={({ field }) => (
                      <label className="flex items-center gap-2 pt-1.5 text-[0.8125rem] text-ink-soft">
                        <Switch size="sm" checked={!field.value} onChange={(open) => field.onChange(!open)} ariaLabel={`Open on ${WEEKDAYS[i]}`} />
                        {field.value ? 'Closed' : 'Open'}
                      </label>
                    )}
                  />
                  {!d?.closed ? (
                    <div className="col-span-2 grid grid-cols-2 gap-2 sm:col-span-1 sm:max-w-xs">
                      <Field error={errs?.open?.message}>{(p) => <Input type="time" aria-label={`${WEEKDAYS[i]} opening time`} {...p} {...register(`days.${i}.open`, { validate: validateDay(i) })} />}</Field>
                      <Field error={errs?.close?.message}>{(p) => <Input type="time" aria-label={`${WEEKDAYS[i]} closing time`} {...p} {...register(`days.${i}.close`, { validate: validateDay(i) })} />}</Field>
                    </div>
                  ) : (
                    <p className="col-span-2 pt-2 text-[0.8125rem] text-ink-soft sm:col-span-1">Closed all day</p>
                  )}
                </div>
              );
            })}
          </div>
          {canEdit && (
            <div>
              <Button size="sm" icon={<Copy className="size-3.5" />} onClick={copyMonday}>
                Copy Monday to every day
              </Button>
            </div>
          )}
          {formState.errors.days?.message && <p className="text-xs font-medium text-nonveg">{formState.errors.days.message}</p>}
        </FormSection>

        <Field label="Note" hint="Optional, e.g. “Kitchen closes 30 minutes before closing.”" error={formState.errors.note?.message} counter={{ value: note.length, max: 200 }}>
          {(p) => <Input {...p} {...register('note', { maxLength: { value: 200, message: 'Use 200 characters or fewer' } })} />}
        </Field>
      </SettingsFrame>
    </form>
  );
}
