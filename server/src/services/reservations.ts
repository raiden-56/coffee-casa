import { prisma } from '../db.js';
import { getSetting } from '../lib/site-config.js';
import { addDays, cafeNow, fromMinutes, toMinutes, weekday } from '../lib/time.js';

export type Slot = { time: string; remaining: number; available: boolean };
export type DayAvailability = {
  date: string;
  open: boolean;
  reason?: string;
  slots: Slot[];
  maxPartySize: number;
};

const HOLDING = ['PENDING', 'CONFIRMED'] as const;

/**
 * Computes bookable slots for a date from saved reservations + configured rules.
 * Nothing is simulated: capacity is maxGuestsPerSlot minus guests already holding the slot.
 */
export async function getAvailability(date: string): Promise<DayAvailability> {
  const [cfg, hours] = await Promise.all([getSetting('reservations'), getSetting('hours')]);
  const base = { date, slots: [] as Slot[], maxPartySize: cfg.maxPartySize };
  const now = cafeNow();

  if (!cfg.enabled) return { ...base, open: false, reason: 'Online reservations are paused right now. Please call us.' };
  if (date < now.date) return { ...base, open: false, reason: 'That date has passed.' };
  if (date > addDays(now.date, cfg.maxAdvanceDays))
    return { ...base, open: false, reason: `Reservations open up to ${cfg.maxAdvanceDays} days ahead.` };
  if (cfg.blackoutDates.includes(date)) return { ...base, open: false, reason: 'We are not taking reservations on this date.' };

  const wd = weekday(date);
  let openMin = toMinutes(cfg.openingTime);
  let closeMin = toMinutes(cfg.closingTime);
  if (cfg.useBusinessHours && hours.published) {
    const d = hours.days[wd];
    if (d.closed || !d.open || !d.close) return { ...base, open: false, reason: 'We are closed on this day.' };
    openMin = toMinutes(d.open);
    closeMin = toMinutes(d.close);
  }
  if (cfg.closedWeekdays.includes(wd)) return { ...base, open: false, reason: 'We are not taking reservations on this day.' };

  const lastSeating = closeMin - cfg.lastSeatingBeforeCloseMinutes;
  const earliest = date === now.date ? now.minutes + cfg.minLeadMinutes : -1;

  const booked = await prisma.reservation.groupBy({
    by: ['time'],
    where: { date, status: { in: [...HOLDING] } },
    _sum: { guests: true },
  });
  const used = new Map(booked.map((b) => [b.time, b._sum.guests ?? 0]));

  const slots: Slot[] = [];
  for (let m = openMin; m <= lastSeating; m += cfg.slotIntervalMinutes) {
    const time = fromMinutes(m);
    const remaining = Math.max(0, cfg.maxGuestsPerSlot - (used.get(time) ?? 0));
    slots.push({ time, remaining, available: m >= earliest && remaining > 0 });
  }
  if (!slots.some((s) => s.available))
    return { ...base, open: slots.length > 0, slots, reason: 'No tables left on this date — try another day.' };
  return { ...base, open: true, slots };
}

export async function assertBookable(date: string, time: string, guests: number, ignoreReservationId?: string) {
  const day = await getAvailability(date);
  if (guests > day.maxPartySize)
    return `For groups larger than ${day.maxPartySize}, please call us so we can arrange seating.`;
  const slot = day.slots.find((s) => s.time === time);
  if (!slot) return day.reason ?? 'That time is not available.';
  let remaining = slot.remaining;
  if (ignoreReservationId) {
    const existing = await prisma.reservation.findUnique({ where: { id: ignoreReservationId } });
    if (existing && existing.date === date && existing.time === time && HOLDING.includes(existing.status as never))
      remaining += existing.guests;
  }
  if (!slot.available && !ignoreReservationId) return 'That time is no longer available.';
  if (guests > remaining) return `Only ${remaining} seat${remaining === 1 ? '' : 's'} left at ${time}.`;
  return null;
}
