import { createBrowserRouter, Link, type RouteObject } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { AuthLayout, linkClass } from '../components/layout/AuthLayout';
import { Button } from '../components/ui/Button';
import { AcceptInvitationPage } from '../features/auth/AcceptInvitationPage';
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage';
import { LoginPage } from '../features/auth/LoginPage';
import { RegisterPage } from '../features/auth/RegisterPage';
import { ResetPasswordPage } from '../features/auth/ResetPasswordPage';
import { GuestRoute, ProtectedRoute, RequirePermission } from './guards';

/** Also shown when a page cannot be downloaded, for example right after a new release. */
function PageError() {
  return (
    <AuthLayout title="Something went wrong">
      <p className="mb-5 text-sm text-muted">This page could not be shown. Reloading usually fixes it.</p>
      <Button onClick={() => window.location.reload()}>Reload page</Button>
    </AuthLayout>
  );
}

const allow = (permission: string, children: RouteObject[]): RouteObject => ({
  element: <RequirePermission permission={permission} />,
  children,
});

export const router = createBrowserRouter([
  {
    errorElement: <PageError />,
    HydrateFallback: () => <p className="p-8 text-sm text-muted">Loading…</p>,
    children: [
      {
        element: <GuestRoute />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/register', element: <RegisterPage /> },
          { path: '/forgot-password', element: <ForgotPasswordPage /> },
        ],
      },
      { path: '/reset-password', element: <ResetPasswordPage /> },
      {
        element: <ProtectedRoute />,
        children: [
          { path: '/accept-invitation', element: <AcceptInvitationPage /> },
          {
            element: <AppLayout />,
            children: [
              { path: '/', lazy: () => import('../features/dashboard/DashboardPage') },
              { path: '/organizations/new', lazy: () => import('../features/settings/NewOrganizationPage') },
              { path: '/settings/profile', lazy: () => import('../features/settings/ProfilePage') },
              allow('invoice:read', [
                { path: '/invoices', lazy: () => import('../features/invoices/InvoicesPage') },
                { path: '/invoices/:id', lazy: () => import('../features/invoices/InvoiceDetailPage') },
                { path: '/invoices/:id/matching', lazy: () => import('../features/matching/MatchingPage') },
                { path: '/duplicates', lazy: () => import('../features/duplicates/DuplicatesPage') },
                { path: '/notifications', lazy: () => import('../features/notifications/NotificationsPage') },
              ]),
              allow('invoice:upload', [
                { path: '/invoices/upload', lazy: () => import('../features/invoices/InvoiceUploadPage') },
              ]),
              allow('purchase-order:read', [
                { path: '/purchase-orders', lazy: () => import('../features/purchase-orders/PurchaseOrdersPage') },
                {
                  path: '/purchase-orders/:id',
                  lazy: () => import('../features/purchase-orders/PurchaseOrderDetailPage'),
                },
                { path: '/vendors', lazy: () => import('../features/vendors/VendorsPage') },
              ]),
              allow('purchase-order:create', [
                {
                  path: '/purchase-orders/upload',
                  lazy: () => import('../features/purchase-orders/PurchaseOrderUploadPage'),
                },
                { path: '/purchase-orders/new', lazy: () => import('../features/purchase-orders/NewPurchaseOrderPage') },
              ]),
              allow('invoice:approve', [
                { path: '/approvals', lazy: () => import('../features/approvals/ApprovalsPage') },
              ]),
              allow('report:read', [{ path: '/audit', lazy: () => import('../features/audit/AuditPage') }]),
              allow('ai:use', [{ path: '/assistant', lazy: () => import('../features/ai/AssistantPage') }]),
              allow('report:read', [
                { path: '/insights', lazy: () => import('../features/insights/InsightsPage') },
                { path: '/analytics', lazy: () => import('../features/analytics/AnalyticsPage') },
                { path: '/reports', lazy: () => import('../features/reports/ReportsPage') },
              ]),
              allow('organization:manage', [
                { path: '/settings/organization', lazy: () => import('../features/settings/OrganizationSettingsPage') },
              ]),
              allow('member:manage', [
                { path: '/settings/users', lazy: () => import('../features/settings/UsersPage') },
              ]),
            ],
          },
        ],
      },
      {
        path: '*',
        element: (
          <AuthLayout title="Page not found">
            <Link to="/" className={linkClass}>
              Go to the dashboard
            </Link>
          </AuthLayout>
        ),
      },
    ],
  },
]);
