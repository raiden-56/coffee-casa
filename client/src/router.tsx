import { lazy } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { SiteLayout } from './site/layout/SiteLayout';
import { RouteError } from './site/components/RouteError';
import { PREVIEW } from './lib/preview';

const Home = lazy(() => import('./site/pages/Home'));
const Menu = lazy(() => import('./site/pages/MenuPage'));
const About = lazy(() => import('./site/pages/About'));
const Gallery = lazy(() => import('./site/pages/GalleryPage'));
const Reservations = lazy(() => import('./site/pages/Reservations'));
const Contact = lazy(() => import('./site/pages/Contact'));
const Legal = lazy(() => import('./site/pages/Legal'));
const NotFound = lazy(() => import('./site/pages/NotFound'));
const AdminApp = lazy(() => (PREVIEW ? import('./site/pages/AdminPreview') : import('./admin/AdminApp')));

export const router = createBrowserRouter([
  {
    element: <SiteLayout />,
    errorElement: <RouteError />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/menu', element: <Menu /> },
      { path: '/about', element: <About /> },
      { path: '/gallery', element: <Gallery /> },
      { path: '/reservations', element: <Reservations /> },
      { path: '/contact', element: <Contact /> },
      { path: '/privacy', element: <Legal kind="privacy" /> },
      { path: '/terms', element: <Legal kind="terms" /> },
      { path: '*', element: <NotFound /> },
    ],
  },
  { path: '/admin/*', element: <AdminApp />, errorElement: <RouteError /> },
], { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' });
