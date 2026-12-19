import { useEffect, useId, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, Check, CircleSlash, Mail, MessageCircle, Pencil, Phone, RotateCcw, Users, X } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate, formatDateTime, formatPhone, formatTime, telHref, waHref } from '@/lib/format';
import { describeError } from '../../lib/errors';
import { actionLabel, cafeToday, RESERVATION_STATUS } from '../../lib/format';
import { keys } from '../../lib/queries';
import type { ActivityLog, ReservationDetail, ReservationStatus } from '../../lib/types';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { Field, Input, Textarea } from '../../ui/Field';
import { Drawer } from '../../ui/Overlay';
import { ErrorState, Notice, Skeleton } from '../../ui/States';
import { useToast } from '../../ui/Toast';
import { SlotPicker } from './SlotPicker';

type Confirmable = 'REJECTED' | 'CANCELLED';

export function ReservationDrawer({ id, onClose }: { id: string | undefined; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: keys.reservation(id ?? ''), queryFn: () => api<ReservationDetail>(`/admin/reservations/${id}`), enabled: Boolean(id) });
  const r = q.data;
  const [confirming, setConfirming] = useState<Confirmable | null>(null);
  const [editing, setEditing] = useState(false);
  const [notes, setNotes] = useState('');
  useEffect(() => {
    setNotes(r?.adminNotes ?? '');
  }, [r?.id, r?.adminNotes]);
  useEffect(() => setEditing(false), [id]);

  const update = useMutation({
    mutationFn: (body: Partial<{ status: ReservationStatus; adminNotes: string | null; date: string; time: string; guests: number }>) =>
      api<ReservationDetail>(`/admin/reservations/${id}`, { method: 'PATCH', body }),
    onSuccess: (_d, body) => {
      if (body.status) toast.success(`Marked ${RESERVATION_STATUS[body.status].label.toLowerCase()}`, r?.code);
      else if (body.date || body.time || body.guests) toast.success('Booking updated', r?.code);
      else toast.success('Notes saved');
      setConfirming(null);
      setEditing(false);
      void qc.invalidateQueries({ queryKey: keys.reservation(id ?? '') });
      void qc.invalidateQueries({ queryKey: keys.reservations });
      void qc.invalidateQueries({ queryKey: keys.dashboard });
      void qc.invalidateQueries({ queryKey: ['admin', 'availability'] });
    },
    onError: (e) => {
      setConfirming(null);
      toast.error('Could not update reservation', describeError(e));
    },
  });

  const setStatus = (status: ReservationStatus) => update.mutate({ status });
  const active = r && (r.status === 'PENDING' || r.status === 'CONFIRMED');

  return (
    <>
      <Drawer
        open={Boolean(id)}
        onClose={onClose}
        width="lg"
        title={r ? `Reservation ${r.code}` : 'Reservation'}
        description={r && <span>Received {formatDateTime(r.createdAt)}</span>}
        footer={r && <StatusActions status={r.status} busy={update.isPending} onSet={setStatus} onConfirm={setConfirming} />}
      >
        {q.isPending ? (
          <div className="space-y-4">
            <Skeleton className="h-20" />
            <Skeleton className="h-32" />
            <Skeleton className="h-24" />
          </div>
        ) : q.error || !r ? (
          <ErrorState error={q.error} onRetry={() => void q.refetch()} />
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={RESERVATION_STATUS[r.status].tone}>{RESERVATION_STATUS[r.status].label}</Badge>
              {r.date < cafeToday() && active && <Badge tone="stone" dot={false}>Date has passed</Badge>}
            </div>

            {r.cancelRequested && active && (
              <Notice
                tone="danger"
                icon={CircleSlash}
                title="The guest asked to cancel"
                action={
                  <Button size="sm" variant="danger" onClick={() => setConfirming('CANCELLED')}>
                    Cancel booking
                  </Button>
                }
              >
                {r.cancelReason ? `Reason: “${r.cancelReason}”` : 'No reason given.'}
              </Notice>
            )}

            <section className="grid gap-3 rounded-lg border border-latte p-4 sm:grid-cols-3">
              <Fact icon={CalendarClock} label="When">
                {formatDate(r.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                <br />
                {formatTime(r.time)}
              </Fact>
              <Fact icon={Users} label="Party">
                {r.guests} guest{r.guests === 1 ? '' : 's'}
              </Fact>
              <div className="flex items-start sm:justify-end">
                {active && !editing && (
                  <Button size="sm" icon={<Pencil className="size-3.5" />} onClick={() => setEditing(true)}>
                    Change booking
                  </Button>
                )}
              </div>
            </section>

            {editing && <EditBooking r={r} busy={update.isPending} onCancel={() => setEditing(false)} onSave={(b) => update.mutate(b)} />}

            <section>
              <h3 className="mb-2 text-[0.8125rem] font-semibold text-ink">Guest</h3>
              <div className="rounded-lg border border-latte">
                <p className="border-b border-latte/60 px-4 py-3 text-sm font-semibold text-ink">{r.name}</p>
                <div className="flex flex-wrap gap-2 px-4 py-3">
                  <ContactLink href={telHref(r.phone)} icon={Phone}>
                    {formatPhone(r.phone)}
                  </ContactLink>
                  <ContactLink href={waHref(r.phone, `Hi ${r.name}, this is Coffee Casa about your reservation ${r.code}.`)} icon={MessageCircle} external>
                    WhatsApp
                  </ContactLink>
                  {r.email && (
                    <ContactLink href={`mailto:${r.email}?subject=${encodeURIComponent(`Your Coffee Casa reservation ${r.code}`)}`} icon={Mail}>
                      {r.email}
                    </ContactLink>
                  )}
                </div>
              </div>
            </section>

            {r.specialRequests && (
              <section>
                <h3 className="mb-2 text-[0.8125rem] font-semibold text-ink">Special requests</h3>
                <p className="rounded-lg border border-latte bg-cream/40 px-4 py-3 text-sm leading-relaxed whitespace-pre-line text-ink">{r.specialRequests}</p>
              </section>
            )}

            <section>
              <Field label="Internal notes" hint="Only visible to staff." counter={{ value: notes.length, max: 1000 }}>
                {(p) => <Textarea rows={3} {...p} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} />}
              </Field>
              <div className="mt-2 flex justify-end">
                <Button size="sm" onClick={() => update.mutate({ adminNotes: notes.trim() || null })} disabled={notes === (r.adminNotes ?? '') || update.isPending}>
                  Save notes
                </Button>
              </div>
            </section>

            <section>
              <h3 className="mb-2 text-[0.8125rem] font-semibold text-ink">History</h3>
              <History rows={r.history} />
            </section>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={confirming !== null}
        onClose={() => setConfirming(null)}
        onConfirm={() => confirming && setStatus(confirming)}
        loading={update.isPending}
        title={confirming === 'REJECTED' ? 'Reject this reservation?' : 'Cancel this reservation?'}
        description={
          confirming === 'REJECTED'
            ? 'The request will be declined and its seats released. Let the guest know by phone or WhatsApp.'
            : 'The booking will be cancelled and its seats released for other guests.'
        }
        confirmLabel={confirming === 'REJECTED' ? 'Reject reservation' : 'Cancel reservation'}
        cancelLabel="Keep booking"
      />
    </>
  );
}

function StatusActions({ status, busy, onSet, onConfirm }: { status: ReservationStatus; busy: boolean; onSet: (s: ReservationStatus) => void; onConfirm: (s: Confirmable) => void }) {
  if (status === 'PENDING')
    return (
      <>
        <Button variant="ghost" onClick={() => onConfirm('REJECTED')} disabled={busy} icon={<X className="size-4" />}>
          Reject
        </Button>
        <Button onClick={() => onConfirm('CANCELLED')} disabled={busy}>
          Cancel
        </Button>
        <Button variant="primary" onClick={() => onSet('CONFIRMED')} loading={busy} icon={<Check className="size-4" />}>
          Confirm
        </Button>
      </>
    );
  if (status === 'CONFIRMED')
    return (
      <>
        <Button variant="ghost" onClick={() => onSet('PENDING')} disabled={busy}>
          Back to pending
        </Button>
        <Button onClick={() => onConfirm('CANCELLED')} disabled={busy}>
          Cancel
        </Button>
        <Button variant="primary" onClick={() => onSet('COMPLETED')} loading={busy} icon={<Check className="size-4" />}>
          Mark completed
        </Button>
      </>
    );
  return (
    <>
      {status === 'COMPLETED' && (
        <Button onClick={() => onSet('CONFIRMED')} disabled={busy}>
          Back to confirmed
        </Button>
      )}
      <Button variant="primary" onClick={() => onSet('PENDING')} loading={busy} icon={<RotateCcw className="size-4" />}>
        Reopen as pending
      </Button>
    </>
  );
}

function EditBooking({ r, busy, onCancel, onSave }: { r: ReservationDetail; busy: boolean; onCancel: () => void; onSave: (b: { date: string; time: string; guests: number }) => void }) {
  const [date, setDate] = useState(r.date);
  const [time, setTime] = useState(r.time);
  const [guests, setGuests] = useState(String(r.guests));
  const labelId = useId();
  const g = Number(guests);
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date) && Boolean(time) && Number.isInteger(g) && g >= 1 && g <= 100;
  const changed = date !== r.date || time !== r.time || g !== r.guests;
  return (
    <section className="space-y-4 rounded-lg border border-caramel/40 bg-[#fffaf3] p-4">
      <h3 className="text-[0.8125rem] font-semibold text-ink">Change date, time or party size</h3>
      <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
        <Field label="Date">
          {(p) => (
            <Input
              type="date"
              {...p}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setTime('');
              }}
            />
          )}
        </Field>
        <Field label="Guests">{(p) => <Input type="number" min={1} max={100} inputMode="numeric" className="tabular-nums" {...p} value={guests} onChange={(e) => setGuests(e.target.value)} />}</Field>
      </div>
      <div>
        <p id={labelId} className="mb-1.5 text-[0.8125rem] font-semibold text-ink">
          Time
        </p>
        <SlotPicker labelId={labelId} date={date} value={time} onChange={setTime} guests={g || 1} current={{ date: r.date, time: r.time, guests: r.guests, holding: r.status === 'PENDING' || r.status === 'CONFIRMED' }} />
      </div>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button size="sm" variant="primary" onClick={() => onSave({ date, time, guests: g })} disabled={!valid || !changed} loading={busy}>
          Save booking
        </Button>
      </div>
    </section>
  );
}

function Fact({ icon: Icon, label, children }: { icon: typeof Users; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-caramel-deep" aria-hidden />
      <div>
        <p className="text-xs text-ink-soft">{label}</p>
        <p className="mt-0.5 text-sm font-semibold text-ink tabular-nums">{children}</p>
      </div>
    </div>
  );
}

function ContactLink({ href, icon: Icon, children, external }: { href: string; icon: typeof Phone; children: ReactNode; external?: boolean }) {
  return (
    <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noreferrer' : undefined} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-latte bg-paper px-2.5 text-[0.8125rem] font-medium text-ink transition-colors hover:border-caramel hover:text-caramel-deep">
      <Icon className="size-3.5" aria-hidden />
      {children}
    </a>
  );
}

function describeChange(key: string, change: unknown) {
  const c = change as { from?: unknown; to?: unknown };
  const fmt = (v: unknown) => {
    if (v === null || v === undefined || v === '') return '—';
    if (key === 'status' && typeof v === 'string' && v in RESERVATION_STATUS) return RESERVATION_STATUS[v as ReservationStatus].label;
    if (key === 'time' && typeof v === 'string') return formatTime(v);
    if (key === 'date' && typeof v === 'string') return formatDate(v);
    if (key === 'adminNotes') return 'updated';
    return String(v);
  };
  const label = { status: 'Status', date: 'Date', time: 'Time', guests: 'Guests', adminNotes: 'Notes' }[key] ?? key;
  if (key === 'adminNotes') return 'Internal notes updated';
  return `${label}: ${fmt(c?.from)} → ${fmt(c?.to)}`;
}

function History({ rows }: { rows: ActivityLog[] }) {
  if (!rows.length) return <p className="text-[0.8125rem] text-ink-soft">Submitted online. No staff changes yet.</p>;
  return (
    <ol className="relative space-y-4 border-l border-latte pl-5">
      {rows.map((a) => {
        const d = (a.details ?? {}) as { changes?: Record<string, unknown>; status?: string };
        const changes = d.changes ? Object.entries(d.changes) : [];
        return (
          <li key={a.id} className="relative">
            <span aria-hidden className="absolute top-1.5 -left-[24.5px] size-2 rounded-full bg-caramel-deep ring-4 ring-paper" />
            <p className="text-[0.8125rem] text-ink">
              <span className="font-semibold">{a.userName ?? 'System'}</span> <span className="text-ink-soft">{actionLabel(a.action).toLowerCase()}</span>
            </p>
            {changes.length > 0 && (
              <ul className="mt-0.5 text-xs text-ink-soft">
                {changes.map(([k, v]) => (
                  <li key={k}>{describeChange(k, v)}</li>
                ))}
              </ul>
            )}
            {a.action === 'reservation.create' && d.status && <p className="mt-0.5 text-xs text-ink-soft">Created as {RESERVATION_STATUS[d.status as ReservationStatus]?.label.toLowerCase() ?? d.status}</p>}
            <p className="mt-0.5 text-xs text-ink-soft/80">{formatDateTime(a.createdAt)}</p>
          </li>
        );
      })}
    </ol>
  );
}
