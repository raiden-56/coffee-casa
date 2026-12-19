import { Suspense, useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { ME_KEY, useMe, useSignOutLocally } from '../lib/auth';
import { describeError } from '../lib/errors';
import { ErrorState, Skeleton } from '../ui/States';
import { useToast } from '../ui/Toast';
import { ChangePasswordDialog } from './ChangePasswordDialog';
import { Sidebar } from './Sidebar';

/** When any admin request returns 401, re-check the session; if it is gone the layout redirects to sign in. */
function useSessionWatcher() {
  const qc = useQueryClient();
  useEffect(() => {
    const check = (err: unknown, key?: readonly unknown[]) => {
      if (err instanceof ApiError && err.status === 401 && !(key && key[1] === 'me')) void qc.invalidateQueries({ queryKey: ME_KEY });
    };
    const unsubQ = qc.getQueryCache().subscribe((e) => {
      if (e.type === 'updated' && e.action.type === 'error') check(e.action.error, e.query.queryKey);
    });
    const unsubM = qc.getMutationCache().subscribe((e) => {
      if (e.type === 'updated' && e.action.type === 'error') check(e.action.error);
    });
    return () => {
      unsubQ();
      unsubM();
    };
  }, [qc]);
}

export function PageFallback() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading page">
      <Skeleton className="h-9 w-56" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}

export function AdminLayout() {
  const { data: me, isPending, error, refetch } = useMe();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const signOutLocally = useSignOutLocally();
  const [navOpen, setNavOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  // A deliberate sign-out shouldn't send the next person back to this page via ?next=.
  const signedOut = useRef(false);
  useSessionWatcher();

  useEffect(() => setNavOpen(false), [location.pathname]);
  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setNavOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [navOpen]);

  const logout = useMutation({
    mutationFn: () => api('/admin/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      signedOut.current = true;
      signOutLocally();
      navigate('/admin/login', { replace: true });
    },
    onError: (e) => toast.error('Could not sign out', describeError(e)),
  });

  if (isPending) {
    return (
      <div className="grid min-h-dvh place-items-center bg-cream" role="status" aria-label="Loading admin">
        <img src="/logo-160.png" alt="" className="size-12 animate-pulse opacity-80" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="grid min-h-dvh place-items-center bg-cream p-6">
        <ErrorState error={error} onRetry={() => void refetch()} />
      </div>
    );
  }
  if (!me) {
    const next = signedOut.current ? '' : location.pathname + location.search;
    return <Navigate to={`/admin/login${next && next !== '/admin' ? `?next=${encodeURIComponent(next)}` : ''}`} replace />;
  }

  const sidebar = (onNavigate?: () => void) => (
    <Sidebar me={me} onNavigate={onNavigate} onChangePassword={() => setPwOpen(true)} onSignOut={() => logout.mutate()} signingOut={logout.isPending} />
  );

  return (
    <div className="min-h-dvh bg-cream">
      <a href="#admin-main" className="sr-only z-50 rounded-md bg-paper px-3 py-2 text-sm font-semibold focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] lg:block">{sidebar()}</aside>

      {/* Mobile / tablet top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-latte bg-paper/95 px-3 pt-[env(safe-area-inset-top)] backdrop-blur-sm lg:hidden">
        <button type="button" onClick={() => setNavOpen(true)} aria-label="Open navigation" aria-expanded={navOpen} aria-controls="admin-mobile-nav" className="grid size-10 place-items-center rounded-md text-ink hover:bg-cream">
          <Menu className="size-5" />
        </button>
        <img src="/logo-160.png" alt="" className="size-7" />
        <p className="text-sm font-semibold text-ink">
          Coffee Casa <span className="font-normal text-ink-soft">· Admin</span>
        </p>
      </header>

      <AnimatePresence>
        {navOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <motion.div className="absolute inset-0 bg-espresso/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setNavOpen(false)} aria-hidden />
            <motion.div
              id="admin-mobile-nav"
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
              className="absolute inset-y-0 left-0 w-[min(84vw,300px)] shadow-2xl"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            >
              {sidebar(() => setNavOpen(false))}
              <button type="button" onClick={() => setNavOpen(false)} aria-label="Close navigation" className="absolute top-3 right-3 grid size-10 place-items-center rounded-md text-cream/70 hover:bg-white/10 hover:text-paper" autoFocus>
                <X className="size-5" />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <main id="admin-main" className="lg:pl-[248px]">
        <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Suspense fallback={<PageFallback />}>
            <Outlet />
          </Suspense>
        </div>
      </main>

      <ChangePasswordDialog open={pwOpen} onClose={() => setPwOpen(false)} />
    </div>
  );
}
