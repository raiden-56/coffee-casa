import { Link } from 'react-router-dom';
import { asset } from '@/lib/preview';

/** Shown at /admin on the static preview, which has no server to sign in to. */
export default function AdminPreview() {
  return (
    <main className="grid min-h-svh place-items-center bg-cream px-6 py-16 text-center">
      <div className="max-w-md">
        <img src={asset('/logo-160.png')} alt="" width={64} height={66} className="mx-auto h-16 w-16" />
        <h1 className="display-md mt-8">The admin portal isn’t part of this preview.</h1>
        <p className="lede mt-4">
          This copy of the website runs without a server or database, so signing in, bookings and editing are not available here.
          The admin portal works on the full version of the site.
        </p>
        <Link to="/" className="btn btn-dark mt-8">Back to the website</Link>
      </div>
    </main>
  );
}
