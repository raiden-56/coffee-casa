import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom';
import { asset } from '@/lib/preview';

export function RouteError() {
  const err = useRouteError();
  const chunkFailed = err instanceof Error && /dynamically imported module|Failed to fetch/i.test(err.message);
  return (
    <main className="grid min-h-svh place-items-center bg-cream px-6 text-center">
      <div className="max-w-md">
        <img src={asset('/logo-160.png')} alt="" width={80} height={83} className="mx-auto mb-8 h-20 w-20" />
        <h1 className="display-md">{isRouteErrorResponse(err) && err.status === 404 ? 'Page not found' : 'Something spilled.'}</h1>
        <p className="lede mt-4">
          {chunkFailed ? 'A new version of the site is available. Reload to continue.' : 'We hit an unexpected problem loading this page.'}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button className="btn btn-dark" onClick={() => window.location.reload()}>Reload</button>
          <Link className="btn btn-ghost-dark" to="/">Back to home</Link>
        </div>
      </div>
    </main>
  );
}
