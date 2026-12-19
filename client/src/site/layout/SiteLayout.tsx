import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, PresenceContext, motion, useReducedMotion } from 'framer-motion';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Header } from './Header';
import { Footer } from './Footer';
import { SmoothScroll, useLenis } from './SmoothScroll';
import { MobileActionBar } from './MobileActionBar';
import { asset } from '@/lib/preview';

function ScrollToTop() {
  const { pathname, search, hash } = useLocation();
  const lenis = useLenis();
  useEffect(() => {
    if (hash) return;
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo(0, 0);
    // let new page layout settle before ScrollTrigger measures
    const t = setTimeout(() => ScrollTrigger.refresh(), 120);
    return () => clearTimeout(t);
  }, [pathname, search, hash, lenis]);
  return null;
}

function PageFallback() {
  return (
    <div className="grid min-h-svh place-items-center bg-espresso" aria-busy="true" aria-label="Loading">
      <img src={asset('/logo-160.png')} alt="" width={64} height={66} className="h-16 w-16 animate-pulse" />
    </div>
  );
}

export function SiteLayout() {
  const { pathname } = useLocation();
  const reduced = useReducedMotion();
  return (
    <SmoothScroll>
      <ScrollToTop />
      <Header />
      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          id="main"
          key={pathname}
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } }}
          exit={reduced ? undefined : { opacity: 0, transition: { duration: 0.25 } }}
        >
          {/* Isolate page content from the route transition: nested motion elements with
              their own `exit` must not hold the outgoing page open (it would stay at opacity 0). */}
          <PresenceContext.Provider value={null}>
            <Suspense fallback={<PageFallback />}>
              <Outlet />
            </Suspense>
          </PresenceContext.Provider>
        </motion.main>
      </AnimatePresence>
      <Footer />
      <MobileActionBar />
    </SmoothScroll>
  );
}
