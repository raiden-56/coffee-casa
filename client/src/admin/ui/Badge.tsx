import type { ReactNode } from 'react';
import clsx from 'clsx';
import type { Tone } from '../lib/format';
import type { Dietary } from '../lib/types';
import { DIETARY_LABEL } from '@/lib/format';

const tones: Record<Tone, string> = {
  neutral: 'bg-cream text-ink-soft ring-latte',
  amber: 'bg-[#fbf0dc] text-[#80520a] ring-[#f0dcb4]',
  green: 'bg-[#e9f2e7] text-[#2a6332] ring-[#cfe3cb]',
  red: 'bg-[#f9e6e3] text-[#94291f] ring-[#efc9c3]',
  stone: 'bg-[#efebe6] text-[#5f5750] ring-[#ddd5cc]',
  brown: 'bg-[#f2e7db] text-[#714421] ring-[#e3cfb9]',
  olive: 'bg-[#eef0e4] text-[#4f5238] ring-[#d9dcc7]',
};
const dots: Record<Tone, string> = {
  neutral: 'bg-ink-soft/60',
  amber: 'bg-[#c98a12]',
  green: 'bg-veg',
  red: 'bg-nonveg',
  stone: 'bg-[#8f857c]',
  brown: 'bg-caramel-deep',
  olive: 'bg-olive',
};

export function Badge({ tone = 'neutral', dot = true, children, className }: { tone?: Tone; dot?: boolean; children: ReactNode; className?: string }) {
  return (
    <span className={clsx('inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset', tones[tone], className)}>
      {dot && <span aria-hidden className={clsx('size-1.5 rounded-full', dots[tone])} />}
      {children}
    </span>
  );
}

/** Indian food-label style marker: square outline with a dot (veg), triangle (non-veg) or dot (egg). */
export function DietaryMark({ dietary, withLabel }: { dietary: Dietary; withLabel?: boolean }) {
  const color = dietary === 'VEG' ? 'text-veg' : dietary === 'NON_VEG' ? 'text-nonveg' : 'text-egg';
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-soft" title={DIETARY_LABEL[dietary]}>
      <span aria-hidden className={clsx('grid size-3.5 place-items-center rounded-[3px] border-[1.5px] border-current', color)}>
        {dietary === 'NON_VEG' ? (
          <span className="size-0 border-x-[3.5px] border-b-[6px] border-x-transparent border-b-current" />
        ) : (
          <span className="size-1.5 rounded-full bg-current" />
        )}
      </span>
      {withLabel ? DIETARY_LABEL[dietary] : <span className="sr-only">{DIETARY_LABEL[dietary]}</span>}
    </span>
  );
}
