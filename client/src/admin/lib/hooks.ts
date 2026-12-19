import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

export function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/**
 * Filter state kept in the URL so lists survive reloads and back/forward.
 * Changing any filter other than `page` resets to the first page.
 */
export function useUrlFilters<K extends string>(keys: readonly K[]) {
  const [params, setParams] = useSearchParams();
  const values = Object.fromEntries(keys.map((k) => [k, params.get(k) ?? ''])) as Record<K, string>;
  const set = useCallback(
    (patch: Partial<Record<K, string | number | null>>) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch) as [string, string | number | null][]) {
            if (v === null || v === '' || v === undefined) next.delete(k);
            else next.set(k, String(v));
          }
          if (!('page' in patch)) next.delete('page');
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );
  return [values, set, params] as const;
}

export function useMediaQuery(query: string) {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}

/**
 * Text input bound to a URL filter with debounce. Returns [draft, setDraft];
 * call setDraft('') yourself when clearing filters.
 */
export function useDebouncedFilter(current: string, apply: (v: string) => void, ms = 300) {
  const [draft, setDraft] = useState(current);
  const debounced = useDebounced(draft, ms);
  const applyRef = useRef(apply);
  const currentRef = useRef(current);
  applyRef.current = apply;
  currentRef.current = current;
  useEffect(() => {
    if (debounced !== currentRef.current) applyRef.current(debounced);
  }, [debounced]);
  return [draft, setDraft] as const;
}
