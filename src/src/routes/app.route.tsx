// Components - Shared
import { LoaderComponent } from '@shared/ui/loader/loader.component';

// Hooks
import { usePageTracking } from '@shared/lib/analytics/page-tracking';

// Libraries
import { Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';

// Routes
import { LandingRedirect } from './landing-redirect.route';
import { ProtectedRoutes } from './protected-routes.route';
import { PublicRoutes } from './public-routes.route';
import { InnerContent } from '@app/routes/inner-content.route';

// Features
import { CATALOG_WORKSPACE_KEY } from '@features/user-administration';

// Sub-Routes
const DashboardRoutes = lazy(() =>
  import('./dashboard.route').then((module) => ({ default: module.DashboardRoutes }))
);

// Pages
const LoginPage = lazy(() =>
  import('@/pages/authentication/login/login.page').then((module) => ({
    default: module.LoginPage,
  }))
);
const RecoveryPasswordPage = lazy(() =>
  import('@/pages/authentication/recovery-password/recovery-password.page').then((module) => ({
    default: module.RecoveryPasswordPage,
  }))
);
const ValidateCodePage = lazy(() =>
  import('@/pages/authentication/validate-code/validate-code.page').then((module) => ({
    default: module.ValidateCodePage,
  }))
);
const ActivatePage = lazy(() =>
  import('@/pages/authentication/activate/activate.page').then((module) => ({
    default: module.ActivatePage,
  }))
);
const NewPasswordPage = lazy(() =>
  import('@/pages/authentication/new-password/new-password.page').then((module) => ({
    default: module.NewPasswordPage,
  }))
);
const DeniedPage = lazy(() =>
  import('@/pages/authentication/denied/denied.page').then((module) => ({
    default: module.DeniedPage,
  }))
);
const NotFoundPage = lazy(() =>
  import('@/pages/authentication/not-found/not-found.page').then((module) => ({
    default: module.NotFoundPage,
  }))
);
const ProfileSettingPage = lazy(() =>
  import('@/pages/settings/profile/profile-setting.page').then((module) => ({
    default: module.ProfileSettingPage,
  }))
);
const ApartmentsPage = lazy(() =>
  import('@/pages/apartments/apartments.page').then((module) => ({
    default: module.ApartmentsPage,
  }))
);
const VisitsPage = lazy(() =>
  import('@/pages/visits/visits.page').then((module) => ({
    default: module.VisitsPage,
  }))
);
const IncidentsPage = lazy(() =>
  import('@/pages/incidents/incidents.page').then((module) => ({
    default: module.IncidentsPage,
  }))
);
const ReservationsPage = lazy(() =>
  import('@/pages/reservations/reservations.page').then((module) => ({
    default: module.ReservationsPage,
  }))
);
const UsersListPage = lazy(() =>
  import('@/pages/admin/users/users-list.page').then((module) => ({
    default: module.UsersListPage,
  }))
);
const PasswordChangeRequiredPage = lazy(() =>
  import('@/pages/authentication/password-change-required/password-change-required.page').then(
    (module) => ({ default: module.PasswordChangeRequiredPage })
  )
);
const CatalogPage = lazy(() =>
  import('@/pages/admin/catalog/catalog.page').then((module) => ({
    default: module.CatalogPage,
  }))
);
const LogsPage = lazy(() =>
  import('@/pages/admin/logs/logs.page').then((module) => ({
    default: module.LogsPage,
  }))
);
const UserDetailPage = lazy(() =>
  import('@/pages/admin/users/user-detail.page').then((module) => ({
    default: module.UserDetailPage,
  }))
);

export const AppRoutes: React.FC = () => {
  usePageTracking();

  return (
    <Suspense fallback={<LoaderComponent />}>
      <Routes>
        {/* ---------- Protected Routes ---------- */}

        <Route element={<ProtectedRoutes />}>
          <Route path="password-change-required" element={<PasswordChangeRequiredPage />} />
          <Route element={<InnerContent />}>
            <Route index element={<LandingRedirect />} />
            <Route element={<ProtectedRoutes roleRequired="HOME" toLanding />}>
              <Route path="home/*" element={<DashboardRoutes />} />
            </Route>
            <Route path="settings" element={<ProfileSettingPage />} />
            <Route element={<ProtectedRoutes roleRequired="APARTMENTS" />}>
              <Route path="apartments" element={<ApartmentsPage />} />
            </Route>
            <Route element={<ProtectedRoutes roleRequired="VISITS" />}>
              <Route path="visits" element={<VisitsPage />} />
            </Route>
            <Route element={<ProtectedRoutes roleRequired="INCIDENTS" />}>
              <Route path="incidents" element={<IncidentsPage />} />
            </Route>
            <Route element={<ProtectedRoutes roleRequired="RESERVATIONS" />}>
              <Route path="reservations" element={<ReservationsPage />} />
            </Route>
            <Route element={<ProtectedRoutes roleRequired="USERS_ADMINISTRATION" />}>
              <Route path="admin/users" element={<UsersListPage />} />
              <Route path="admin/users/:id" element={<UserDetailPage />} />
            </Route>
            <Route element={<ProtectedRoutes roleRequired={CATALOG_WORKSPACE_KEY} />}>
              <Route path="admin/catalog" element={<CatalogPage />} />
            </Route>
            <Route element={<ProtectedRoutes roleRequired="LOGS_ADMINISTRATION" />}>
              <Route path="admin/logs" element={<LogsPage />} />
            </Route>
          </Route>
        </Route>

        {/* ---------- Public Routes ---------- */}

        <Route element={<PublicRoutes />}>
          <Route index element={<Navigate replace to="login" />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="passwordRecovery" element={<RecoveryPasswordPage />} />
          <Route path="validateCode" element={<ValidateCodePage />} />
          <Route path="newPassword" element={<NewPasswordPage />} />
        </Route>

        {/* Outside PublicRoutes: the link works even in a browser that is already signed in. */}
        <Route path="activate" element={<ActivatePage />} />

        {/* ---------- Static Routes ---------- */}

        <Route path="denied" element={<DeniedPage />} />

        <Route path="notFound" element={<NotFoundPage />} />

        {/* ---------- Fallback ---------- */}
        <Route path="*" element={<Navigate replace to="/notFound" />} />
      </Routes>
    </Suspense>
  );
};
