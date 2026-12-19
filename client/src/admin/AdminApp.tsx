import { lazy, useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import './admin.css';
import { AdminLayout } from './layout/AdminLayout';
import { Guard, NotFoundPanel } from './layout/Guard';
import { ToastProvider } from './ui/Toast';
import { LoginPage } from './pages/auth/LoginPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';

const DashboardPage = lazy(() => import('./pages/dashboard/DashboardPage'));
const MenuPage = lazy(() => import('./pages/menu/MenuPage'));
const CategoriesPage = lazy(() => import('./pages/categories/CategoriesPage'));
const ReservationsPage = lazy(() => import('./pages/reservations/ReservationsPage'));
const GalleryPage = lazy(() => import('./pages/gallery/GalleryPage'));
const ContentPage = lazy(() => import('./pages/content/ContentPage'));
const EnquiriesPage = lazy(() => import('./pages/enquiries/EnquiriesPage'));
const UsersPage = lazy(() => import('./pages/users/UsersPage'));
const ActivityPage = lazy(() => import('./pages/activity/ActivityPage'));
const SettingsPage = lazy(() => import('./pages/settings/SettingsPage'));

export default function AdminApp() {
  useEffect(() => {
    document.body.classList.add('cc-admin');
    return () => document.body.classList.remove('cc-admin');
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <meta name="robots" content="noindex, nofollow" />
        <Routes>
          <Route path="login" element={<LoginPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
          <Route path="reset-password" element={<ResetPasswordPage />} />
          <Route element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<Guard perm="dashboard:read"><DashboardPage /></Guard>} />
            <Route path="menu" element={<Guard perm="menu:write"><MenuPage /></Guard>} />
            <Route path="categories" element={<Guard perm="menu:write"><CategoriesPage /></Guard>} />
            <Route path="reservations/:id?" element={<Guard perm="reservations:manage"><ReservationsPage /></Guard>} />
            <Route path="gallery" element={<Guard perm="gallery:write"><GalleryPage /></Guard>} />
            <Route path="content" element={<Guard perm="content:write"><ContentPage /></Guard>} />
            <Route path="enquiries" element={<Guard perm="enquiries:manage"><EnquiriesPage /></Guard>} />
            <Route path="users" element={<Guard perm="users:manage"><UsersPage /></Guard>} />
            <Route path="activity-logs" element={<Guard perm="logs:read"><ActivityPage /></Guard>} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<NotFoundPanel />} />
          </Route>
        </Routes>
      </ToastProvider>
    </MotionConfig>
  );
}
