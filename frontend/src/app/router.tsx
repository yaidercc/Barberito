import { Navigate, type RouteObject } from 'react-router';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RequireAuth } from '@/features/auth/components/RequireAuth';
import { CalendarPage } from '@/features/calendar/pages/CalendarPage';
import { EarningsPage } from '@/features/earnings/pages/EarningsPage';
import { SettingsPage } from '@/features/settings/pages/SettingsPage';
import { TodayPage } from '@/features/today/pages/TodayPage';
import { AppLayout } from './AppLayout';
import { ErrorPage } from './ErrorPage';
import { NotFoundPage } from './NotFoundPage';

export const routes: RouteObject[] = [
  {
    errorElement: <ErrorPage />,
    children: [
      { path: '/', element: <Navigate to="/app/hoy" replace /> },
      { path: '/login', element: <LoginPage /> },
      {
        path: '/app',
        element: (
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        ),
        children: [
          { index: true, element: <Navigate to="/app/hoy" replace /> },
          { path: 'hoy', element: <TodayPage /> },
          { path: 'calendario', element: <CalendarPage /> },
          { path: 'ganancias', element: <EarningsPage /> },
          { path: 'ajustes', element: <SettingsPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
