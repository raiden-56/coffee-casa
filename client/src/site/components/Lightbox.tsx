import { useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { GalleryImage } from '@/lib/types';
import { imgSrc, srcSet } from '@/lib/format';
import { useLenis } from '../layout/SmoothScroll';

export function Lightbox({ images, index, onChange, onClose }: { images: GalleryImage[]; index: number | null; onChange: (i: number) => void; onClose: () => void }) {
  const lenis = useLenis();
  const closeRef = useRef<HTMLButtonElement>(null);
  const open = index !== null && images[index];
  const go = useCallback((d: number) => index !== null && onChange((index + d + images.length) % images.length), [index, images.length, onChange]);

  useEffect(() => {
    if (index === null) return;
    const prev = document.activeElement as HTMLElement | null;
    lenis?.stop();
    document.documentElement.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      lenis?.start();
      document.documentElement.style.overflow = '';
      window.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index === null]);

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, go]);

  return createPortal(
    <AnimatePresence>
      {open && index !== null && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`Photo ${index + 1} of ${images.length}: ${images[index].title}`}
          className="fixed inset-0 z-[80] flex flex-col bg-espresso/95 text-cream"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="flex items-center justify-between px-5 py-4 sm:px-8">
            <p className="text-sm tabular-nums text-cream/60">{index + 1} / {images.length}</p>
            <button ref={closeRef} onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full ring-1 ring-cream/25 hover:bg-cream/10" aria-label="Close">
              <X size={18} />
            </button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-20">
            <AnimatePresence mode="wait" initial={false}>
              <motion.img
                key={images[index].id}
                src={imgSrc(images[index].url, 1600)}
                srcSet={srcSet(images[index].url, [800, 1200, 1600, 2000])}
                sizes="90vw"
                alt={images[index].alt}
                className="max-h-full max-w-full rounded-[2px] object-contain select-none"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.4}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -70) go(1);
                  else if (info.offset.x > 70) go(-1);
                }}
              />
            </AnimatePresence>
            <button onClick={() => go(-1)} className="absolute left-4 hidden h-12 w-12 place-items-center rounded-full bg-cream/10 hover:bg-cream/20 sm:grid" aria-label="Previous photo">
              <ChevronLeft />
            </button>
            <button onClick={() => go(1)} className="absolute right-4 hidden h-12 w-12 place-items-center rounded-full bg-cream/10 hover:bg-cream/20 sm:grid" aria-label="Next photo">
              <ChevronRight />
            </button>
          </div>
          <div className="px-5 py-5 text-center sm:px-8">
            <p className="font-display text-2xl">{images[index].title}</p>
            <p className="mt-1 text-sm text-cream/60 sm:hidden">Swipe to browse</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
