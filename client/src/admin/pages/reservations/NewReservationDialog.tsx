import { useEffect, useId } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { applyServerErrors, describeError } from '../../lib/errors';
import { cafeToday } from '../../lib/format';
import { keys } from '../../lib/queries';
import type { Reservation } from '../../lib/types';
import { Button } from '../../ui/Button';
import { Field, Input, Textarea } from '../../ui/Field';
import { Dialog } from '../../ui/Overlay';
import { Notice } from '../../ui/States';
import { Segmented } from '../../ui/Tabs';
import { useToast } from '../../ui/Toast';
import { SlotPicker } from './SlotPicker';

type Values = { name: string; phone: string; email: string; date: string; time: string; guests: string; specialRequests: string; status: 'CONFIRMED' | 'PENDING'; adminNotes: string };
const empty = (): Values => ({ name: '', phone: '', email: '', date: cafeToday(), time: '', guests: '2', specialRequests: '', status: 'CONFIRMED', adminNotes: '' });
const KNOWN = ['name', 'phone', 'email', 'date', 'time', 'guests', 'specialRequests', 'status', 'adminNotes'];

export function NewReservationDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (r: Reservation) => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const slotLabel = useId();
  const { register, control, handleSubmit, reset, setError, watch, setValue, formState, clearErrors } = useForm<Values>({ defaultValues: empty() });
  const date = watch('date');
  useEffect(() => setValue('time', ''), [date, setValue]);

  const m = useMutation({
    mutationFn: (v: Values) =>
      api<Reservation>('/admin/reservations', {
        method: 'POST',
        body: {
          name: v.name.trim(),
          phone: v.phone.trim(),
          email: v.email.trim(),
          date: v.date,
          time: v.time,
          guests: Number(v.guests),
          specialRequests: v.specialRequests.trim() || undefined,
          status: v.status,
          adminNotes: v.adminNotes.trim() || undefined,
        },
      }),
    onSuccess: (r) => {
      toast.success('Reservation created', `${r.code} · ${r.name}`);
      void qc.invalidateQueries({ queryKey: keys.reservations });
      void qc.invalidateQueries({ queryKey: keys.dashboard });
      void qc.invalidateQueries({ queryKey: ['admin', 'availability'] });
      onCreated(r);
    },
    onError: (e) => {
      if (e instanceof ApiError && e.fields) {
        const unmapped = applyServerErrors(e, setError, KNOWN);
        if (unmapped.length) toast.error('Please check the form', unmapped.join(' · '));
      }
    },
  });

  const resetMutation = m.reset;
  useEffect(() => {
    if (open) {
      reset(empty());
      resetMutation();
    }
  }, [open, reset, resetMutation]);

  const e = formState.errors;
  const serverMsg = m.error && !(m.error instanceof ApiError && m.error.fields) ? describeError(m.error) : null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      dismissable={!m.isPending}
      size="lg"
      title="New reservation"
      description="For phone and walk-in bookings. Capacity rules from Settings still apply."
      footer={
        <>
          <Button onClick={onClose} disabled={m.isPending}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="new-reservation-form" loading={m.isPending}>
            Create reservation
          </Button>
        </>
      }
    >
      <form
        id="new-reservation-form"
        className="grid gap-5"
        noValidate
        onSubmit={handleSubmit((v) => {
          if (!v.time) return setError('time', { message: 'Choose a time' });
          m.mutate(v);
        })}
      >
        {serverMsg && <Notice tone="danger">{serverMsg}</Notice>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Guest name" required error={e.name?.message}>
            {(p) => <Input data-autofocus autoComplete="off" {...p} {...register('name', { required: 'Enter the guest’s name', minLength: { value: 2, message: 'Enter the guest’s name' }, maxLength: 80 })} />}
          </Field>
          <Field label="Phone" required error={e.phone?.message}>
            {(p) => <Input type="tel" inputMode="tel" placeholder="+91 98765 43210" {...p} {...register('phone', { required: 'Enter a phone number' })} />}
          </Field>
          <Field label="Email" hint="Optional" error={e.email?.message}>
            {(p) => <Input type="email" inputMode="email" {...p} {...register('email', { pattern: { value: /^$|^\S+@\S+\.\S+$/, message: 'Enter a valid email' } })} />}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date" required error={e.date?.message}>
              {(p) => <Input type="date" min={cafeToday()} {...p} {...register('date', { required: 'Choose a date' })} />}
            </Field>
            <Field label="Guests" required error={e.guests?.message}>
              {(p) => <Input type="number" inputMode="numeric" min={1} max={100} className="tabular-nums" {...p} {...register('guests', { required: 'Required', validate: (v) => (/^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 100) || '1–100' })} />}
            </Field>
          </div>
        </div>
        <div>
          <p id={slotLabel} className="mb-1.5 text-[0.8125rem] font-semibold text-ink">
            Time <span className="text-nonveg" aria-hidden>*</span>
          </p>
          <Controller
            control={control}
            name="time"
            render={({ field }) => (
              <SlotPicker
                labelId={slotLabel}
                date={date}
                value={field.value}
                guests={Number(watch('guests')) || 1}
                onChange={(t) => {
                  field.onChange(t);
                  clearErrors('time');
                }}
                error={e.time?.message}
              />
            )}
          />
        </div>
        <Field label="Special requests" hint="Shared with the guest’s booking, e.g. birthday, high chair." error={e.specialRequests?.message}>
          {(p) => <Textarea rows={2} {...p} {...register('specialRequests', { maxLength: { value: 500, message: 'Use 500 characters or fewer' } })} />}
        </Field>
        <Field label="Internal notes" hint="Only visible to staff." error={e.adminNotes?.message}>
          {(p) => <Textarea rows={2} {...p} {...register('adminNotes', { maxLength: { value: 1000, message: 'Use 1000 characters or fewer' } })} />}
        </Field>
        <div>
          <p className="mb-1.5 text-[0.8125rem] font-semibold text-ink">Status</p>
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <Segmented
                label="Status"
                value={field.value}
                onChange={field.onChange}
                items={[
                  { value: 'CONFIRMED', label: 'Confirmed' },
                  { value: 'PENDING', label: 'Pending' },
                ]}
              />
            )}
          />
        </div>
      </form>
    </Dialog>
  );
}
