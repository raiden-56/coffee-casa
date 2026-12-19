import { Link } from 'react-router-dom';
import { useSite } from '../hooks/data';

/** Admin-managed announcement strip; renders nothing unless enabled with text. */
export function PromoBar() {
  const { data } = useSite();
  const p = data?.content.promo;
  if (!p?.enabled || !p.text) return null;
  const external = /^https?:/.test(p.href);
  return (
    <div className="relative z-[51] bg-caramel px-4 py-2.5 text-center text-sm font-medium text-paper">
      {p.text}{' '}
      {p.href && p.linkLabel && (external ? (
        <a href={p.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{p.linkLabel}</a>
      ) : (
        <Link to={p.href} className="underline underline-offset-4">{p.linkLabel}</Link>
      ))}
    </div>
  );
}
