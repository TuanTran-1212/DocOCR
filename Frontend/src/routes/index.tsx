import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { LoginPage } from '@/pages/LoginPage';
import { DocumentsPage } from '@/pages/DocumentsPage';
import { UploadPage } from '@/pages/UploadPage';
import { ReviewPage } from '@/pages/ReviewPage';
import { ReviewQueuePage } from '@/pages/ReviewQueuePage';
import { UsersPage } from '@/pages/admin/UsersPage';
import { RulesPage } from '@/pages/admin/RulesPage';
import { AuditLogsPage } from '@/pages/admin/AuditLogsPage';
import { StatsPage } from '@/pages/admin/StatsPage';
import { ForbiddenPage, NotFoundPage } from '@/pages/ErrorPages';
import { RequireAuth } from './guards';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  // Trang lỗi đặt ngoài AppLayout để hiển thị full-screen, không kẹp sidebar/header.
  { path: '/forbidden', element: <ForbiddenPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to="/documents" replace /> },
          { path: 'documents', element: <DocumentsPage /> },
          { path: 'upload', element: <UploadPage /> },
          { path: 'review', element: <ReviewQueuePage /> },
          { path: 'review/:id', element: <ReviewPage /> },
          {
            element: <RequireAuth roles={['Admin']} />,
            children: [
              { path: 'admin/users', element: <UsersPage /> },
              { path: 'admin/rules', element: <RulesPage /> },
              { path: 'admin/audit-logs', element: <AuditLogsPage /> },
              { path: 'admin/stats', element: <StatsPage /> },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]);
