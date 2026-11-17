import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from './AppShell';
import { NotFound, RouteError } from './RouteStates';

/** Feature routes are code-split, so students never download the teacher bundle and vice versa. */
export const router = createBrowserRouter([
  {
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      { index: true, lazy: () => import('@/features/landing/LandingPage').then((m) => ({ Component: m.LandingPage })) },
      {
        path: 'student',
        lazy: () => import('@/features/student/StudentHome').then((m) => ({ Component: m.StudentHome })),
      },
      {
        path: 'student/practice/:skillId',
        lazy: () => import('@/features/student/PracticePage').then((m) => ({ Component: m.PracticePage })),
      },
      {
        path: 'teacher',
        lazy: () => import('@/features/teacher/TeacherLayout').then((m) => ({ Component: m.TeacherLayout })),
        children: [
          { index: true, lazy: () => import('@/features/teacher/TeacherOverview').then((m) => ({ Component: m.TeacherOverview })) },
          {
            path: 'classes/:classId',
            lazy: () => import('@/features/teacher/TeacherDashboard').then((m) => ({ Component: m.TeacherDashboard })),
          },
          {
            path: 'students/:studentId',
            lazy: () => import('@/features/teacher/StudentDetail').then((m) => ({ Component: m.StudentDetail })),
          },
        ],
      },
      {
        path: 'design-system',
        lazy: () => import('@/features/design/DesignSystemPage').then((m) => ({ Component: m.DesignSystemPage })),
      },
      { path: '*', element: <NotFound /> },
    ],
  },
]);
