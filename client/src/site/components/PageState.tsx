import type { UseQueryResult } from '@tanstack/react-query';
import { asset } from '@/lib/preview';

/** Full-page loading / error state for data-driven pages. */
export function PageState({ query, dark = true }: { query: UseQueryResult<unknown>; dark?: boolean }) {
  if (query.isError)
    return (
      <div className={`grid min-h-svh place-items-center px-6 text-center ${dark ? 'bg-espresso text-cream' : 'bg-cream'}`}>
        <div>
          <p className="display-md">We couldn’t load this page.</p>
          <p className="mt-3 opacity-70">Please check your connection and try again.</p>
          <button className="btn btn-primary mt-8" onClick={() => query.refetch()}>Try again</button>
        </div>
      </div>
    );
  return (
    <div className={`grid min-h-svh place-items-center ${dark ? 'bg-espresso' : 'bg-cream'}`} aria-busy="true" aria-label="Loading">
      <img src={asset('/logo-160.png')} alt="" width={64} height={66} className="h-16 w-16 animate-pulse" />
    </div>
  );
}
