import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, LabelList, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CalendarRange, UtensilsCrossed } from 'lucide-react';
import { formatDate } from '@/lib/format';
import { num } from '../../lib/format';
import type { TrendPoint } from '../../lib/types';
import { Segmented } from '../../ui/Tabs';
import { EmptyState } from '../../ui/States';

// Validated with the dataviz palette checker against the paper surface (#FFFDF9): CVD ΔE 19+, legend + tooltip + table as relief.
export const SERIES = { requests: '#C98A2E', confirmed: '#9C4120', single: '#9A5F31' } as const;
const AXIS = { fontSize: 11, fill: '#6b5548' };
const GRID = '#efe4d6';

type TipEntry = { dataKey?: unknown; name?: unknown; value?: unknown; color?: string };
function ChartTooltip({ active, payload, label, labelFormatter }: { active?: boolean; payload?: readonly TipEntry[]; label?: unknown; labelFormatter?: (l: string) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-36 rounded-md border border-latte bg-paper px-3 py-2 text-xs shadow-[0_8px_24px_-12px_rgba(43,24,18,0.35)]">
      <p className="mb-1 font-semibold text-ink">{labelFormatter ? labelFormatter(String(label)) : String(label ?? "")}</p>
      {payload.map((p) => (
        <p key={String(p.dataKey)} className="flex items-center justify-between gap-4 text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-2 rounded-[2px]" style={{ background: p.color }} />
            {String(p.name)}
          </span>
          <span className="font-semibold text-ink tabular-nums">{num(Number(p.value))}</span>
        </p>
      ))}
    </div>
  );
}

const shortDate = (d: string) => formatDate(d, { day: 'numeric', month: 'short' });

export function TrendChart({ data, today }: { data: TrendPoint[]; today: string }) {
  const [metric, setMetric] = useState<'bookings' | 'guests'>('bookings');
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const empty = data.every((d) => d.requests === 0);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4 sm:px-5">
        <Segmented
          label="Metric"
          value={metric}
          onChange={setMetric}
          items={[
            { value: 'bookings', label: 'Bookings' },
            { value: 'guests', label: 'Guests' },
          ]}
        />
        <Segmented
          label="Display"
          value={view}
          onChange={setView}
          items={[
            { value: 'chart', label: 'Chart' },
            { value: 'table', label: 'Table' },
          ]}
        />
      </div>
      {empty ? (
        <EmptyState icon={CalendarRange} title="No reservations in this window yet" description={`Bookings dated ${shortDate(data[0]?.date ?? today)} – ${shortDate(data[data.length - 1]?.date ?? today)} will appear here as they come in.`} />
      ) : view === 'table' ? (
        <div className="max-h-80 overflow-y-auto px-4 py-3 sm:px-5">
          <table className="w-full text-left text-[0.8125rem]">
            <caption className="sr-only">Reservations by date</caption>
            <thead className="sticky top-0 bg-paper text-xs text-ink-soft">
              <tr>
                <th className="py-1.5 font-semibold">Date</th>
                <th className="py-1.5 text-right font-semibold">Requests</th>
                <th className="py-1.5 text-right font-semibold">Confirmed</th>
                <th className="py-1.5 text-right font-semibold">Guests</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {data.map((d) => (
                <tr key={d.date} className={d.date === today ? 'bg-cream/70 font-semibold' : undefined}>
                  <td className="border-t border-latte/60 py-1.5">
                    {formatDate(d.date)}
                    {d.date === today && ' · today'}
                  </td>
                  <td className="border-t border-latte/60 py-1.5 text-right">{d.requests}</td>
                  <td className="border-t border-latte/60 py-1.5 text-right">{d.confirmed}</td>
                  <td className="border-t border-latte/60 py-1.5 text-right">{d.guests}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-72 px-1 pt-3 pb-2 sm:px-3" role="img" aria-label={metric === 'bookings' ? 'Bar chart of reservation requests and confirmed bookings by date' : 'Bar chart of expected guests by date'}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 16, right: 12, bottom: 0, left: -12 }} barGap={2} barCategoryGap="22%">
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="date" tickFormatter={shortDate} tick={AXIS} tickLine={false} axisLine={{ stroke: '#e8d8c4' }} interval="preserveStartEnd" minTickGap={18} />
              <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} width={40} />
              <Tooltip cursor={{ fill: 'rgba(232,216,196,0.35)' }} content={(p) => <ChartTooltip active={p.active} payload={p.payload as readonly TipEntry[]} label={p.label} labelFormatter={(l) => formatDate(l, { weekday: 'short', day: 'numeric', month: 'short' })} />} />
              <ReferenceLine x={today} stroke="#6b5548" strokeDasharray="3 3" label={{ value: 'Today', position: 'top', fontSize: 11, fill: '#6b5548' }} />
              {metric === 'bookings' ? (
                <>
                  <Legend verticalAlign="top" align="right" height={28} iconType="square" iconSize={8} wrapperStyle={{ fontSize: 12, color: '#6b5548' }} />
                  <Bar dataKey="requests" name="Requests" fill={SERIES.requests} radius={[4, 4, 0, 0]} maxBarSize={18} />
                  <Bar dataKey="confirmed" name="Confirmed" fill={SERIES.confirmed} radius={[4, 4, 0, 0]} maxBarSize={18} />
                </>
              ) : (
                <Bar dataKey="guests" name="Guests" fill={SERIES.single} radius={[4, 4, 0, 0]} maxBarSize={22} />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function CategoryChart({ data }: { data: { name: string; count: number }[] }) {
  if (!data.length) return <EmptyState icon={UtensilsCrossed} title="No categories yet" description="Create categories to organise the menu." />;
  const height = data.length * 26 + 24;
  return (
    <div className="px-2 py-3 sm:px-4" style={{ height }} role="img" aria-label="Number of menu items in each category">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 36, bottom: 0, left: 0 }} barCategoryGap={5}>
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis type="category" dataKey="name" tick={{ ...AXIS, fill: '#2b1812' }} tickLine={false} axisLine={false} width={150} interval={0} />
          <Tooltip cursor={{ fill: 'rgba(232,216,196,0.35)' }} content={(p) => <ChartTooltip active={p.active} payload={p.payload as readonly TipEntry[]} label={p.label} />} />
          <Bar dataKey="count" name="Items" fill={SERIES.single} radius={[0, 4, 4, 0]} maxBarSize={16}>
            <LabelList dataKey="count" position="right" style={{ fontSize: 11, fill: '#6b5548', fontVariantNumeric: 'tabular-nums' }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
