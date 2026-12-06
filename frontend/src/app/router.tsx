import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AppLayout } from './layouts/app-layout';
import { AuthLayout } from './layouts/auth-layout';
import { PublicLayout } from './layouts/public-layout';
import { ProtectedRoute, PublicOnlyRoute } from './route-guards';
import { PageSkeleton } from '@/components/page-skeleton';
import { NotFoundPage } from '@/components/ui/not-found-page';

const LandingPage = lazy(() => import('@/features/landing/LandingPage'));
const AboutPage = lazy(() => import('@/features/about/AboutPage'));
const LoginPage = lazy(() => import('@/features/auth/LoginPage'));
const SignupPage = lazy(() => import('@/features/auth/SignupPage'));
const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage'));
const JourneySelectionPage = lazy(() => import('@/features/journey/JourneySelectionPage'));
const JourneyStartPage = lazy(() => import('@/features/journey/JourneyStartPage'));
const JourneyReviewPage = lazy(() => import('@/features/journey/JourneyReviewPage'));
const JourneyGeneratingPage = lazy(() => import('@/features/journey/JourneyGeneratingPage'));
const PlanPage = lazy(() => import('@/features/plan/PlanPage'));
const DayViewPage = lazy(() => import('@/features/plan/DayViewPage'));
const DayEditorPage = lazy(() => import('@/features/plan/DayEditorPage'));
const LibraryPage = lazy(() => import('@/features/exercises/LibraryPage'));
const WorkoutPage = lazy(() => import('@/features/workout/WorkoutPage'));
const ExerciseSessionPage = lazy(() => import('@/features/workout/ExerciseSessionPage'));
const ProgressPage = lazy(() => import('@/features/progress/ProgressPage'));
const DietPage = lazy(() => import('@/features/diet/DietPage'));
const DietPlanPage = lazy(() => import('@/features/diet/DietPlanPage'));
const DietAssistantPage = lazy(() => import('@/features/diet/DietAssistantPage'));
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage'));

function ScrollToTop() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);
  return null;
}

export function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageSkeleton />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<LandingPage />} />
            <Route path="about" element={<AboutPage />} />
          </Route>

          <Route element={<PublicOnlyRoute />}>
            <Route element={<AuthLayout />}>
              <Route path="login" element={<LoginPage />} />
              <Route path="signup" element={<SignupPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="journey" element={<JourneySelectionPage />} />
              <Route path="journey/start" element={<JourneyStartPage />} />
              <Route path="journey/review" element={<JourneyReviewPage />} />
              <Route path="journey/generating" element={<JourneyGeneratingPage />} />
              <Route path="plan" element={<PlanPage />} />
              <Route path="plan/:day/view" element={<DayViewPage />} />
              <Route path="plan/:day" element={<DayEditorPage />} />
              <Route path="exercises" element={<LibraryPage />} />
              <Route path="workout" element={<WorkoutPage />} />
              <Route path="workout/exercise/:planExerciseId" element={<ExerciseSessionPage />} />
              <Route path="progress" element={<ProgressPage />} />
              <Route path="diet" element={<DietPage />} />
              <Route path="diet/plan" element={<DietPlanPage />} />
              <Route path="diet/assistant" element={<DietAssistantPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </>
  );
}
