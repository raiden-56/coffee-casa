import { ChevronLeft, ChevronRight } from 'lucide-react';
import { num } from '../lib/format';
import { IconButton } from './Button';

export function Pagination({ page, pageSize, total, onPage, noun = 'results' }: { page: number; pageSize: number; total: number; onPage: (p: number) => void; noun?: string }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3 border-t border-latte/70 px-4 py-3 text-[0.8125rem] text-ink-soft sm:px-5">
      <p className="tabular-nums">
        <span className="font-semibold text-ink">
          {num(from)}–{num(to)}
        </span>{' '}
        of {num(total)} {noun}
      </p>
      <div className="flex items-center gap-1">
        <IconButton label="Previous page" variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft className="size-4" />
        </IconButton>
        <span className="min-w-16 text-center tabular-nums" aria-current="page">
          {page} / {pages}
        </span>
        <IconButton label="Next page" variant="secondary" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          <ChevronRight className="size-4" />
        </IconButton>
      </div>
    </nav>
  );
}
