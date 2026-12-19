import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { asset } from '@/lib/preview';

export function Logo({ light = true, className, onClick }: { light?: boolean; className?: string; onClick?: () => void }) {
  return (
    <Link to="/" onClick={onClick} className={clsx('group inline-flex items-center gap-3', className)} aria-label="Coffee Casa — home">
      <img src={asset('/logo-160.png')} alt="" width={44} height={46} className="h-11 w-11 shrink-0 transition-transform duration-700 ease-out-expo group-hover:rotate-[-8deg]" />
      <span className={clsx('font-display text-[1.55rem] leading-none tracking-tight', light ? 'text-cream' : 'text-espresso')}>
        Coffee <em className="text-caramel">Casa</em>
      </span>
    </Link>
  );
}
