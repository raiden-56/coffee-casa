import { useState, type ImgHTMLAttributes } from 'react';
import clsx from 'clsx';
import { imgSrc, srcSet } from '@/lib/format';

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
  src: string;
  alt: string;
  sizes?: string;
  width?: number;
  priority?: boolean;
  wrapperClassName?: string;
};

/** Responsive, lazy image with a warm placeholder and fade-in. */
export function SmartImage({ src, alt, sizes = '100vw', width = 1200, priority, className, wrapperClassName, ...rest }: Props) {
  const [loaded, setLoaded] = useState(false);
  return (
    <span className={clsx('relative block overflow-hidden bg-latte/60', wrapperClassName)}>
      <img
        src={imgSrc(src, width)}
        srcSet={srcSet(src)}
        sizes={sizes}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={clsx('h-full w-full object-cover transition-[opacity,transform] duration-700 ease-out-expo', loaded ? 'opacity-100' : 'opacity-0', className)}
        {...rest}
      />
    </span>
  );
}
