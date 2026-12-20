import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { PageSkeleton } from '@/components/page-skeleton';
import { useMe } from '@/features/auth/api';
import { hasWorkoutAccess } from '@/features/workout/access';

export function ProtectedRoute() {
  const { data: user, isLoading } = useMe();
  const location = useLocation();

  if (isLoading) return <PageSkeleton />;
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }
  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { data: user, isLoading } = useMe();
  const location = useLocation();
  if (isLoading) return null;
  if (user) {
    const next = new URLSearchParams(location.search).get('next');
    const safeNext = next && next.startsWith('/') && !next.startsWith('//') ? next : '/plan';
    return <Navigate to={safeNext} replace />;
  }
  return <Outlet />;
}

export function WorkoutEntryGuard() {
  if (!hasWorkoutAccess()) {
    return <Navigate to="/plan" replace />;
  }
  return <Outlet />;
}
