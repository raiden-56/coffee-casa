import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { CalendarPlus, TriangleAlert, X } from 'lucide-react';
import clsx from 'clsx';
import { formatDate, WEEKDAYS } from '@/lib/format';
import type { ReservationConfig } from '@/lib/types';
import { cafeToday } from '../../lib/format';
import { Button } from '../../ui/Button';
import { Field, FormSection, Input, Select } from '../../ui/Field';
import { Notice } from '../../ui/States';
import { Switch } from '../../ui/Switch';
import { SettingsFrame } from './SettingsForms';
import { useSaveSetting } from './useSaveSetting';

const ORDER = [1, 2, 3, 4, 5, 6, 0];

export function ReservationRulesForm({ value, canEdit, hoursPublished }: { value: ReservationConfig; canEdit: boolean; hoursPublished: boolean }) {
  const { register, control, handleSubmit, reset, setError, getValues, formState } = useForm<ReservationConfig>({ defaultValues: value });
  const save = useSaveSetting('reservations', setError, (v) => reset(v));
  const useHours = useWatch({ control, name: 'useBusinessHours' });
  const [blackoutDraft, setBlackoutDraft] = useState('');
  const e = formState.errors;
  const num = (name: keyof ReservationConfig, label: string, min: number, max: number, hint?: string, suffix?: string) => (
    <Field label={label} hint={hint} error={e[name]?.message as string | undefined}>
      {(p) => (
        <div className="relative">
          <Input
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            className={clsx('tabular-nums', suffix && 'pr-16')}
            {...p}
            {...register(name, { valueAsNumber: true, required: 'Required', min: { value: min, message: `At least ${min}` }, max: { value: max, message: `At most ${max}` }, validate: (v) => Number.isInteger(v) || 'Whole numbers only' })}
          />
          {suffix && <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-ink-soft">{suffix}</span>}
        </div>
      )}
    </Field>
  );

  return (
    <form id="settings-reservations" noValidate onSubmit={handleSubmit((v) => save.mutate(v))}>
      <SettingsFrame formId="settings-reservations" canEdit={canEdit} dirty={formState.isDirty} saving={save.isPending} onReset={() => reset()}>
        {!value.reviewed && (
          <Notice tone="warning" icon={TriangleAlert} title="These reservation rules are placeholders">
            The seating window, capacity and lead times below are starting defaults, not confirmed café policy. Check every value with the owner before launch, then switch on “Rules reviewed” and save.
          </Notice>
        )}

        <div className="grid gap-4">
          <Controller control={control} name="enabled" render={({ field }) => <Switch label="Accept online reservations" description="When off, the booking form asks guests to call instead." checked={field.value} onChange={field.onChange} />} />
          <Controller
            control={control}
            name="useBusinessHours"
            render={({ field }) => (
              <Switch
                label="Follow published opening hours"
                description={hoursPublished ? 'Each day’s seating window follows Opening hours. The times below are used only if hours are unpublished.' : 'Opening hours aren’t published yet, so the seating window below is used for every day.'}
                checked={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </div>

        <FormSection title="Seating window" description={useHours && hoursPublished ? 'Currently overridden by published opening hours.' : 'Applies to every day that takes bookings.'}>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="First seating" error={e.openingTime?.message}>
              {(p) => <Input type="time" {...p} {...register('openingTime', { required: 'Required' })} />}
            </Field>
            <Field label="Closing time" error={e.closingTime?.message}>
              {(p) => <Input type="time" {...p} {...register('closingTime', { required: 'Required', validate: (v) => v > getValues('openingTime') || 'Must be after the first seating' })} />}
            </Field>
            {num('lastSeatingBeforeCloseMinutes', 'Last seating before close', 0, 240, undefined, 'minutes')}
          </div>
        </FormSection>

        <FormSection title="Capacity">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Slot interval" error={e.slotIntervalMinutes?.message}>
              {(p) => (
                <Select {...p} {...register('slotIntervalMinutes', { valueAsNumber: true })}>
                  {[15, 30, 45, 60].map((n) => (
                    <option key={n} value={n}>
                      Every {n} minutes
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            {num('maxGuestsPerSlot', 'Guests per time slot', 1, 500, 'Total seats bookable at the same time.')}
            {num('maxPartySize', 'Largest online party', 1, 100, 'Bigger groups are asked to call.')}
          </div>
        </FormSection>

        <FormSection title="Booking window">
          <div className="grid gap-4 sm:grid-cols-2">
            {num('minLeadMinutes', 'Minimum notice', 0, 10080, 'How far ahead a same-day booking must be made.', 'minutes')}
            {num('maxAdvanceDays', 'Book up to', 1, 365, undefined, 'days ahead')}
          </div>
        </FormSection>

        <FormSection title="No online bookings on" description="Weekdays the café doesn’t take reservations.">
          <Controller
            control={control}
            name="closedWeekdays"
            render={({ field }) => (
              <div className="flex flex-wrap gap-2" role="group" aria-label="Weekdays without reservations">
                {ORDER.map((d) => {
                  const on = field.value.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={on}
                      onClick={() => field.onChange(on ? field.value.filter((x) => x !== d) : [...field.value, d].sort())}
                      className={clsx('h-9 rounded-md px-3 text-[0.8125rem] font-semibold ring-1 transition-colors ring-inset disabled:opacity-60', on ? 'bg-espresso text-cream ring-espresso' : 'bg-paper text-ink-soft ring-latte hover:text-ink')}
                    >
                      {WEEKDAYS[d]!.slice(0, 3)}
                    </button>
                  );
                })}
              </div>
            )}
          />
        </FormSection>

        <FormSection title="Blackout dates" description="Specific dates with no online bookings, e.g. private events or holidays.">
          <Controller
            control={control}
            name="blackoutDates"
            render={({ field }) => {
              const add = () => {
                if (!/^\d{4}-\d{2}-\d{2}$/.test(blackoutDraft) || field.value.includes(blackoutDraft)) return;
                field.onChange([...field.value, blackoutDraft].sort());
                setBlackoutDraft('');
              };
              return (
                <div className="grid gap-3">
                  <div className="flex max-w-sm gap-2">
                    <Input type="date" min={cafeToday()} value={blackoutDraft} onChange={(ev) => setBlackoutDraft(ev.target.value)} aria-label="Blackout date to add" />
                    <Button icon={<CalendarPlus className="size-4" />} onClick={add} disabled={!blackoutDraft}>
                      Add
                    </Button>
                  </div>
                  {field.value.length ? (
                    <ul className="flex flex-wrap gap-2">
                      {field.value.map((d) => (
                        <li key={d} className={clsx('inline-flex h-8 items-center gap-1.5 rounded-md bg-cream pr-1 pl-2.5 text-[0.8125rem] font-medium ring-1 ring-latte', d < cafeToday() ? 'text-ink-soft line-through' : 'text-ink')}>
                          {formatDate(d, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                          <button type="button" onClick={() => field.onChange(field.value.filter((x) => x !== d))} className="grid size-6 place-items-center rounded text-ink-soft hover:text-nonveg" aria-label={`Remove ${d}`}>
                            <X className="size-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[0.8125rem] text-ink-soft">No blackout dates.</p>
                  )}
                </div>
              );
            }}
          />
        </FormSection>

        <div className="rounded-lg border border-latte bg-cream/40 p-4">
          <Controller control={control} name="reviewed" render={({ field }) => <Switch label="Rules reviewed" description="Confirm the owner has checked these values. This removes the placeholder warning." checked={field.value} onChange={field.onChange} />} />
        </div>
      </SettingsFrame>
    </form>
  );
}
