import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarPlus, Check, Minus, Phone, Plus, Search } from 'lucide-react';
import clsx from 'clsx';
import { api, ApiError, errorMessage } from '@/lib/api';
import type { DayAvailability, PublicReservation, ReservationStatus } from '@/lib/types';
import { formatDate, formatPhone, formatTime, telHref } from '@/lib/format';
import { useSite } from '../hooks/data';
import { PREVIEW } from '@/lib/preview';
import { Seo } from '../components/Seo';
import { PageHeader } from '../components/PageHeader';
import { PageState } from '../components/PageState';

const STORAGE_KEY = 'cc:last-booking';

/** Today's date in the café's timezone (Asia/Kolkata), as YYYY-MM-DD. */
function cafeToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
function addDays(date: string, n: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const phoneRe = /^(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$|^\+\d[\d\s-]{7,16}$/;
const bookingSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(80),
  phone: z.string().trim().regex(phoneRe, 'Enter a valid mobile number'),
  email: z.union([z.string().trim().email('Enter a valid email'), z.literal('')]),
  specialRequests: z.string().max(500, 'Keep it under 500 characters'),
  website: z.string().max(0),
});
type BookingForm = z.infer<typeof bookingSchema>;

export default function Reservations() {
  const site = useSite();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'manage' ? 'manage' : 'book';
  if (!site.data) return <PageState query={site} />;
  const setTab = (t: 'book' | 'manage') => setParams(t === 'manage' ? { tab: 'manage' } : {}, { replace: true, preventScrollReset: true });

  return (
    <>
      <Seo title="Reserve a Table" description="Book a table at Coffee Casa, HRBR Layout, Kalyananagar, Bangalore. Choose a date, time and party size online." />
      <PageHeader eyebrow="Reservations" title="Save me a seat." intro="Pick a date and time — we’ll hold your table and confirm it shortly." />
      <section className="bg-paper py-14 sm:py-20">
        <div className="container-x">
          <div role="tablist" aria-label="Reservation options" className="inline-flex rounded-full bg-cream p-1 ring-1 ring-latte">
            {(['book', 'manage'] as const).map((t) => (
              <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={clsx('relative h-11 rounded-full px-6 text-sm font-semibold', tab === t ? 'text-paper' : 'text-ink-soft hover:text-espresso')}>
                {tab === t && <motion.span layoutId="res-tab" className="absolute inset-0 rounded-full bg-espresso" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                <span className="relative">{t === 'book' ? 'Book a table' : 'Manage a booking'}</span>
              </button>
            ))}
          </div>
          <div className="mt-10">
            {PREVIEW ? (
              <Closed phone={site.data.business.phone} preview />
            ) : tab === 'book' ? (
              site.data.reservations.enabled ? (
                <BookingFlow maxParty={site.data.reservations.maxPartySize} maxDays={site.data.reservations.maxAdvanceDays} phone={site.data.business.phone} onManage={() => setTab('manage')} />
              ) : (
                <Closed phone={site.data.business.phone} />
              )
            ) : (
              <ManageBooking />
            )}
          </div>
        </div>
      </section>
    </>
  );
}

function Closed({ phone, preview }: { phone: string; preview?: boolean }) {
  return (
    <div className="max-w-xl rounded-[2px] bg-cream p-8 sm:p-12">
      <h2 className="display-md">{preview ? 'Online booking isn’t on this preview.' : 'Online booking is paused.'}</h2>
      <p className="lede mt-4">{preview ? 'This is a preview of the new website. Please call us to book a table.' : 'Please call us and we’ll do our best to find you a table.'}</p>
      <a href={telHref(phone)} className="btn btn-dark mt-8"><Phone size={16} /> {formatPhone(phone)}</a>
    </div>
  );
}

// ---------------------------------------------------------------------------
function BookingFlow({ maxParty, maxDays, phone, onManage }: { maxParty: number; maxDays: number; phone: string; onManage: () => void }) {
  const today = cafeToday();
  const days = useMemo(() => Array.from({ length: Math.min(14, maxDays + 1) }, (_, i) => addDays(today, i)), [today, maxDays]);
  const [guests, setGuests] = useState(2);
  const [date, setDate] = useState(today);
  const [time, setTime] = useState<string | null>(null);
  const [done, setDone] = useState<PublicReservation | null>(null);

  const availability = useQuery({
    queryKey: ['availability', date],
    queryFn: () => api<DayAvailability>('/reservations/availability', { query: { date } }),
    staleTime: 20_000,
    refetchInterval: 60_000,
  });
  useEffect(() => setTime(null), [date]);
  const slots = availability.data?.slots ?? [];
  const chosen = slots.find((s) => s.time === time);
  const tooBigForSlot = chosen && chosen.remaining < guests;

  const form = useForm<BookingForm>({ resolver: zodResolver(bookingSchema), defaultValues: { name: '', phone: '', email: '', specialRequests: '', website: '' } });
  const submit = useMutation({
    mutationFn: (v: BookingForm) => api<PublicReservation>('/reservations', { method: 'POST', body: { ...v, date, time, guests } }),
    onSuccess: (r, v) => {
      setDone(r);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ code: r.code, phone: v.phone }));
      } catch {
        /* storage unavailable */
      }
      window.scrollTo({ top: 0 });
    },
    onError: (e) => {
      if (e instanceof ApiError && e.fields) for (const [k, msgs] of Object.entries(e.fields)) if (msgs?.[0]) form.setError(k as keyof BookingForm, { message: msgs[0] });
      availability.refetch();
    },
  });

  if (done) return <Confirmation r={done} phone={phone} onManage={onManage} />;

  const partyTooLarge = guests > maxParty;
  return (
    <form onSubmit={form.handleSubmit((v) => time && submit.mutate(v))} noValidate className="grid grid-cols-1 gap-12 lg:grid-cols-12">
      <div className="min-w-0 space-y-10 lg:col-span-7">
        {/* Guests */}
        <fieldset>
          <legend className="field-label text-base">How many guests?</legend>
          <div className="mt-2 flex items-center gap-4">
            <button type="button" onClick={() => setGuests((g) => Math.max(1, g - 1))} disabled={guests <= 1} className="grid h-12 w-12 place-items-center rounded-full ring-1 ring-latte hover:bg-cream disabled:opacity-40" aria-label="Fewer guests">
              <Minus size={18} />
            </button>
            <output aria-live="polite" className="w-28 text-center font-display text-4xl tabular-nums">
              {guests} <span className="font-sans text-sm text-ink-soft">{guests === 1 ? 'guest' : 'guests'}</span>
            </output>
            <button type="button" onClick={() => setGuests((g) => Math.min(maxParty + 1, g + 1))} disabled={guests > maxParty} className="grid h-12 w-12 place-items-center rounded-full ring-1 ring-latte hover:bg-cream disabled:opacity-40" aria-label="More guests">
              <Plus size={18} />
            </button>
          </div>
          {partyTooLarge && (
            <p className="mt-3 text-sm text-nonveg">
              For groups larger than {maxParty}, please <a href={telHref(phone)} className="underline">call us</a> so we can arrange seating.
            </p>
          )}
        </fieldset>

        {/* Date */}
        <fieldset>
          <legend className="field-label text-base">Pick a date</legend>
          <div className="-mx-5 mt-2 overflow-x-auto px-5 pb-2 [scrollbar-width:thin] sm:mx-0 sm:px-0" data-lenis-prevent-touch>
            <div className="flex w-max gap-2">
              {days.map((d, i) => {
                const active = d === date;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDate(d)}
                    aria-pressed={active}
                    className={clsx('flex w-[4.6rem] flex-col items-center rounded-xl py-3 ring-1 transition-colors', active ? 'bg-espresso text-cream ring-espresso' : 'bg-paper ring-latte hover:ring-caramel')}
                  >
                    <span className={clsx('text-xs font-semibold', active ? 'text-caramel' : 'text-ink-soft')}>{i === 0 ? 'Today' : i === 1 ? 'Tmrw' : formatDate(d, { weekday: 'short' })}</span>
                    <span className="font-display text-3xl leading-none">{formatDate(d, { day: 'numeric' })}</span>
                    <span className="text-xs opacity-70">{formatDate(d, { month: 'short' })}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <label className="mt-3 inline-flex items-center gap-3 text-sm text-ink-soft">
            Another date
            <input type="date" className="field min-h-10 w-auto py-1.5 text-sm" min={today} max={addDays(today, maxDays)} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </label>
        </fieldset>

        {/* Time */}
        <fieldset>
          <legend className="field-label text-base">Choose a time <span className="font-normal text-ink-soft">· {formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}</span></legend>
          <div className="mt-3 min-h-28">
            {availability.isLoading ? (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5" aria-busy="true">
                {Array.from({ length: 10 }, (_, i) => <div key={i} className="h-12 animate-pulse rounded-xl bg-cream" />)}
              </div>
            ) : availability.isError ? (
              <p className="text-nonveg">Couldn’t load times. <button type="button" className="underline" onClick={() => availability.refetch()}>Try again</button></p>
            ) : !slots.some((s) => s.available) ? (
              <p className="rounded-xl bg-cream p-5 text-ink-soft">{availability.data?.reason ?? 'No tables available on this date.'}</p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-5">
                {slots.map((s) => {
                  const fits = s.available && s.remaining >= guests;
                  const active = s.time === time;
                  return (
                    <button
                      key={s.time}
                      type="button"
                      disabled={!fits}
                      onClick={() => setTime(s.time)}
                      aria-pressed={active}
                      className={clsx(
                        'relative h-12 rounded-xl text-sm font-semibold tabular-nums ring-1 transition-colors',
                        active ? 'bg-caramel text-paper ring-caramel' : fits ? 'bg-paper ring-latte hover:ring-caramel' : 'cursor-not-allowed bg-cream/60 text-ink-soft/40 line-through ring-transparent',
                      )}
                      title={!s.available ? 'Unavailable' : s.remaining < guests ? `Only ${s.remaining} seats left` : undefined}
                    >
                      {formatTime(s.time)}
                      {fits && s.remaining <= 6 && <span className={clsx('absolute -top-2 right-2 rounded-full px-1.5 text-[0.65rem]', active ? 'bg-espresso text-cream' : 'bg-olive text-paper')}>{s.remaining} left</span>}
                    </button>
                  );
                })}
              </div>
            )}
            {tooBigForSlot && <p className="mt-3 text-sm text-nonveg">That time can’t fit {guests} guests — please pick another.</p>}
          </div>
        </fieldset>
      </div>

      {/* Details */}
      <div className="min-w-0 lg:col-span-5">
        <div className="rounded-[2px] bg-cream p-6 sm:p-8 lg:sticky" style={{ top: 'calc(var(--header-offset) + 1.5rem)' }}>
          <h2 className="font-display text-3xl">Your details</h2>
          <p className="mt-2 text-sm text-ink-soft">
            {time ? (
              <>Table for <b className="text-espresso">{guests}</b> on <b className="text-espresso">{formatDate(date, { weekday: 'short', day: 'numeric', month: 'short' })}</b> at <b className="text-espresso">{formatTime(time)}</b></>
            ) : (
              'Choose a time to continue.'
            )}
          </p>
          <div className="mt-6 space-y-5">
            <Field label="Full name" error={form.formState.errors.name?.message}>
              <input className="field" autoComplete="name" {...form.register('name')} aria-invalid={!!form.formState.errors.name} />
            </Field>
            <Field label="Mobile number" error={form.formState.errors.phone?.message}>
              <input className="field" type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" {...form.register('phone')} aria-invalid={!!form.formState.errors.phone} />
            </Field>
            <Field label="Email (optional)" error={form.formState.errors.email?.message}>
              <input className="field" type="email" autoComplete="email" {...form.register('email')} aria-invalid={!!form.formState.errors.email} />
            </Field>
            <Field label="Special requests (optional)" error={form.formState.errors.specialRequests?.message}>
              <textarea className="field min-h-24 resize-y" rows={3} placeholder="Birthday, high chair, window seat…" {...form.register('specialRequests')} />
            </Field>
            <input type="text" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden {...form.register('website')} />
          </div>
          {submit.isError && !(submit.error instanceof ApiError && submit.error.fields) && (
            <p role="alert" className="mt-5 rounded-xl bg-nonveg/10 p-4 text-sm text-nonveg">{errorMessage(submit.error)}</p>
          )}
          <button type="submit" className="btn btn-dark mt-7 w-full" disabled={!time || !!tooBigForSlot || partyTooLarge || submit.isPending}>
            {submit.isPending ? 'Reserving…' : 'Request reservation'}
          </button>
          <p className="mt-4 text-center text-xs text-ink-soft">
            By booking you agree to our <Link to="/terms" className="underline">terms</Link> and <Link to="/privacy" className="underline">privacy policy</Link>.
          </p>
        </div>
      </div>
    </form>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      {children}
      {error && <span className="field-error block" role="alert">{error}</span>}
    </label>
  );
}

const STATUS_COPY: Record<ReservationStatus, { label: string; tone: string; text: string }> = {
  PENDING: { label: 'Awaiting confirmation', tone: 'bg-egg/15 text-[#8a5d06]', text: 'We’ve received your request and will confirm it shortly.' },
  CONFIRMED: { label: 'Confirmed', tone: 'bg-veg/12 text-veg', text: 'Your table is confirmed. See you soon!' },
  REJECTED: { label: 'Not available', tone: 'bg-nonveg/10 text-nonveg', text: 'Sorry — we couldn’t accommodate this booking. Please try another time or call us.' },
  CANCELLED: { label: 'Cancelled', tone: 'bg-ink-soft/10 text-ink-soft', text: 'This reservation has been cancelled.' },
  COMPLETED: { label: 'Completed', tone: 'bg-olive/15 text-olive', text: 'Thanks for visiting Coffee Casa!' },
};

function icsFile(r: PublicReservation) {
  const [h, m] = r.time.split(':').map(Number);
  const start = `${r.date.replace(/-/g, '')}T${String(h).padStart(2, '0')}${String(m).padStart(2, '0')}00`;
  const endH = h + 1 + Math.floor((m + 30) / 60);
  const end = `${r.date.replace(/-/g, '')}T${String(endH).padStart(2, '0')}${String((m + 30) % 60).padStart(2, '0')}00`;
  const body = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Coffee Casa//Reservations//EN', 'BEGIN:VEVENT',
    `UID:${r.code}@coffeecasa.co`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART;TZID=Asia/Kolkata:${start}`, `DTEND;TZID=Asia/Kolkata:${end}`,
    `SUMMARY:Table at Coffee Casa (${r.guests})`, `DESCRIPTION:Reservation ${r.code}`,
    'LOCATION:Coffee Casa\\, No. 233\\, 9th Main\\, 1st Block\\, HRBR Layout\\, Kalyananagar\\, Bangalore 560043',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  return URL.createObjectURL(new Blob([body], { type: 'text/calendar' }));
}

function Confirmation({ r, phone, onManage }: { r: PublicReservation; phone: string; onManage: () => void }) {
  const ics = useMemo(() => icsFile(r), [r]);
  useEffect(() => () => URL.revokeObjectURL(ics), [ics]);
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-2xl text-center" role="status">
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-caramel text-paper"><Check size={28} /></span>
      <h2 className="display-md mt-6">Request received, {r.name.split(' ')[0]}.</h2>
      <p className="lede mt-4">{STATUS_COPY[r.status].text}</p>
      <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-[2px] bg-latte text-left sm:grid-cols-4">
        {[
          ['Reference', r.code],
          ['Date', formatDate(r.date, { weekday: 'short', day: 'numeric', month: 'short' })],
          ['Time', formatTime(r.time)],
          ['Guests', String(r.guests)],
        ].map(([k, v]) => (
          <div key={k} className="bg-cream p-5">
            <dt className="text-xs text-ink-soft">{k}</dt>
            <dd className="mt-1 font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-sm text-ink-soft">Keep your reference <b className="text-espresso">{r.code}</b> and phone number to check or cancel this booking.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <a href={ics} download={`coffee-casa-${r.code}.ics`} className="btn btn-dark"><CalendarPlus size={16} /> Add to calendar</a>
        <button type="button" onClick={onManage} className="btn btn-ghost-dark">Manage booking</button>
        <a href={telHref(phone)} className="btn btn-ghost-dark"><Phone size={16} /> Call us</a>
      </div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
const lookupSchema = z.object({ code: z.string().trim().min(4, 'Enter your reference, e.g. CC-AB12CD'), phone: z.string().trim().regex(phoneRe, 'Enter the mobile number used to book') });

function ManageBooking() {
  const saved = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') as { code: string; phone: string } | null;
    } catch {
      return null;
    }
  }, []);
  const form = useForm<z.infer<typeof lookupSchema>>({ resolver: zodResolver(lookupSchema), defaultValues: { code: saved?.code ?? '', phone: saved?.phone ?? '' } });
  const [found, setFound] = useState<PublicReservation | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [reason, setReason] = useState('');
  const lookup = useMutation({
    mutationFn: (v: z.infer<typeof lookupSchema>) => api<PublicReservation>('/reservations/lookup', { method: 'POST', body: v }),
    onSuccess: setFound,
  });
  const cancel = useMutation({
    mutationFn: () => api<PublicReservation>('/reservations/cancel', { method: 'POST', body: { ...form.getValues(), reason } }),
    onSuccess: (r) => {
      setFound(r);
      setConfirmCancel(false);
    },
  });

  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
      <form onSubmit={form.handleSubmit((v) => lookup.mutate(v))} noValidate className="space-y-5 lg:col-span-5">
        <h2 className="font-display text-3xl">Find your booking</h2>
        <Field label="Booking reference" error={form.formState.errors.code?.message}>
          <input className="field uppercase" placeholder="CC-XXXXXX" autoCapitalize="characters" {...form.register('code')} aria-invalid={!!form.formState.errors.code} />
        </Field>
        <Field label="Mobile number" error={form.formState.errors.phone?.message}>
          <input className="field" type="tel" inputMode="tel" {...form.register('phone')} aria-invalid={!!form.formState.errors.phone} />
        </Field>
        {lookup.isError && <p role="alert" className="text-sm text-nonveg">{lookup.error instanceof ApiError && lookup.error.status === 404 ? 'We couldn’t find a booking with those details.' : errorMessage(lookup.error)}</p>}
        <button className="btn btn-dark" disabled={lookup.isPending}><Search size={16} /> {lookup.isPending ? 'Searching…' : 'Find booking'}</button>
      </form>

      <div className="lg:col-span-7">
        <AnimatePresence mode="wait">
          {found ? (
            <motion.div key={found.code + found.status + found.cancelRequested} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-[2px] bg-cream p-6 sm:p-10" aria-live="polite">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-semibold tabular-nums">{found.code}</p>
                <span className={clsx('rounded-full px-3 py-1 text-sm font-semibold', STATUS_COPY[found.status].tone)}>{STATUS_COPY[found.status].label}</span>
              </div>
              <p className="mt-6 font-display text-4xl leading-tight">
                {formatDate(found.date, { weekday: 'long', day: 'numeric', month: 'long' })}, {formatTime(found.time)}
              </p>
              <p className="mt-2 text-ink-soft">Table for {found.guests} · booked by {found.name}</p>
              <p className="mt-6">{STATUS_COPY[found.status].text}</p>
              {found.cancelRequested && found.status === 'CONFIRMED' && <p className="mt-3 text-sm font-semibold text-caramel-deep">Your cancellation request has been sent to our team.</p>}
              {['PENDING', 'CONFIRMED'].includes(found.status) && !found.cancelRequested && (
                <div className="mt-8 border-t border-latte pt-6">
                  {!confirmCancel ? (
                    <button className="btn btn-ghost-dark" onClick={() => setConfirmCancel(true)}>{found.status === 'PENDING' ? 'Cancel this request' : 'Request cancellation'}</button>
                  ) : (
                    <div className="space-y-4">
                      <label className="block">
                        <span className="field-label">Reason (optional)</span>
                        <input className="field" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
                      </label>
                      {cancel.isError && <p role="alert" className="text-sm text-nonveg">{errorMessage(cancel.error)}</p>}
                      <div className="flex flex-wrap gap-3">
                        <button className="btn bg-nonveg text-paper hover:bg-nonveg/90" onClick={() => cancel.mutate()} disabled={cancel.isPending}>{cancel.isPending ? 'Sending…' : 'Yes, cancel'}</button>
                        <button className="btn btn-ghost-dark" onClick={() => setConfirmCancel(false)}>Keep booking</button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid h-full min-h-56 place-items-center rounded-[2px] border border-dashed border-latte p-10 text-center text-ink-soft">
              Enter your reference and mobile number to see your booking status.
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
