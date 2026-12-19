import { useQuery } from '@tanstack/react-query';
import { CalendarOff } from 'lucide-react';
import clsx from 'clsx';
import { api } from '@/lib/api';
import { formatTime } from '@/lib/format';
import type { DayAvailability } from '@/lib/types';
import { Skeleton } from '../../ui/States';

type Props = {
  date: string;
  value: string;
  onChange: (time: string) => void;
  guests: number;
  /** When editing an existing booking, its current slot stays selectable and seats it already holds count as free. */
  current?: { date: string; time: string; guests: number; holding: boolean };
  error?: string;
  labelId?: string;
};

export function useAvailability(date: string) {
  return useQuery({
    queryKey: ['admin', 'availability', date],
    queryFn: () => api<DayAvailability>('/reservations/availability', { query: { date } }),
    enabled: /^\d{4}-\d{2}-\d{2}$/.test(date),
    staleTime: 15_000,
  });
}

export function SlotPicker({ date, value, onChange, guests, current, error, labelId }: Props) {
  const { data, isPending, isError } = useAvailability(date);
  if (!date) return <p className="text-[0.8125rem] text-ink-soft">Choose a date to see available times.</p>;
  if (isPending)
    return (
      <div className="grid grid-cols-3 gap-2 xs:grid-cols-4 sm:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => (
          <Skeleton key={i} className="h-12" />
        ))}
      </div>
    );
  if (isError || !data) return <p className="text-[0.8125rem] text-nonveg">Couldn’t load availability for this date.</p>;

  const slots = data.slots;
  return (
    <div>
      {data.reason && (
        <p className={clsx('mb-2 flex items-center gap-2 text-[0.8125rem]', slots.length ? 'text-ink-soft' : 'text-[#80520a]')}>
          <CalendarOff className="size-4 shrink-0" aria-hidden />
          {data.reason}
        </p>
      )}
      {slots.length > 0 && (
        <div role="radiogroup" aria-labelledby={labelId} className="grid grid-cols-3 gap-2 xs:grid-cols-4 sm:grid-cols-5">
          {slots.map((s) => {
            const isCurrent = current && current.date === date && current.time === s.time;
            const free = s.remaining + (isCurrent && current.holding ? current.guests : 0);
            const selectable = isCurrent || (current ? free > 0 : s.available);
            const tooSmall = free < guests;
            const active = value === s.time;
            return (
              <button
                key={s.time}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={!selectable}
                onClick={() => onChange(s.time)}
                className={clsx(
                  'flex h-12 flex-col items-center justify-center rounded-md border text-[0.8125rem] font-semibold tabular-nums transition-colors disabled:cursor-not-allowed disabled:border-latte/60 disabled:bg-cream/40 disabled:text-ink-soft/45 disabled:line-through',
                  active ? 'border-espresso bg-espresso text-cream' : 'border-latte bg-paper text-ink hover:border-caramel',
                )}
              >
                {formatTime(s.time)}
                <span className={clsx('text-[0.6875rem] font-medium', active ? 'text-cream/70' : tooSmall && selectable ? 'text-nonveg' : 'text-ink-soft')}>{free} seats</span>
              </button>
            );
          })}
        </div>
      )}
      {error && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-nonveg">
          {error}
        </p>
      )}
      <p className="mt-2 text-xs text-ink-soft">Party size limit: {data.maxPartySize}. Seat counts update live from existing bookings.</p>
    </div>
  );
}
