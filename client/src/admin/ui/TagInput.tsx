import { useState, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import clsx from 'clsx';

type Props = { id?: string; value: string[]; onChange: (tags: string[]) => void; max?: number; maxLength?: number; placeholder?: string; invalid?: boolean; describedBy?: string };

export function TagInput({ id, value, onChange, max = 10, maxLength = 30, placeholder = 'Type and press Enter', invalid, describedBy }: Props) {
  const [draft, setDraft] = useState('');
  const add = (raw: string) => {
    const parts = raw
      .split(',')
      .map((t) => t.trim().slice(0, maxLength))
      .filter(Boolean);
    if (!parts.length) return;
    const next = [...value];
    for (const p of parts) if (!next.some((t) => t.toLowerCase() === p.toLowerCase()) && next.length < max) next.push(p);
    onChange(next);
    setDraft('');
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      add(draft);
    } else if (e.key === 'Backspace' && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  };
  return (
    <div className={clsx('flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border bg-paper px-2 py-1.5 focus-within:border-caramel focus-within:ring-2 focus-within:ring-caramel/20 sm:min-h-9', invalid ? 'border-nonveg' : 'border-latte')}>
      {value.map((t) => (
        <span key={t} className="inline-flex h-6 items-center gap-1 rounded bg-cream px-2 text-xs font-medium text-ink ring-1 ring-latte">
          {t}
          <button type="button" onClick={() => onChange(value.filter((x) => x !== t))} className="-mr-1 rounded p-0.5 text-ink-soft hover:text-nonveg" aria-label={`Remove tag ${t}`}>
            <X className="size-3" />
          </button>
        </span>
      ))}
      {value.length < max && (
        <input
          id={id}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKey}
          onBlur={() => add(draft)}
          placeholder={value.length ? '' : placeholder}
          aria-describedby={describedBy}
          maxLength={maxLength * 3}
          className="h-6 min-w-24 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-soft/55 focus-visible:outline-none sm:text-sm"
        />
      )}
    </div>
  );
}
