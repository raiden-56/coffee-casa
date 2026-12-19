import { Link } from 'react-router-dom';
import { Seo } from '../components/Seo';

export default function NotFound() {
  return (
    <section className="grain relative grid min-h-svh place-items-center bg-espresso px-6 text-center text-cream">
      <Seo title="Page not found" noindex />
      <div>
        <p className="font-display text-[clamp(7rem,22vw,16rem)] leading-none text-caramel italic">404</p>
        <h1 className="display-md mt-2">This cup is empty.</h1>
        <p className="mx-auto mt-4 max-w-md text-cream/70">The page you’re looking for has moved or never existed.</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn btn-primary">Back to home</Link>
          <Link to="/menu" className="btn btn-ghost-light">View the menu</Link>
        </div>
      </div>
    </section>
  );
}
