import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import {
  ProtectedRoute,
  PublicOnlyRoute,
  RoleRedirect,
} from '@/components/ProtectedRoute';
import { Toaster } from '@/components/ui/sonner';
import { AuthLayout } from '@/layouts/AuthLayout';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { CompanyDetailsPage } from '@/pages/CompanyDetailsPage';
import { CreateJobPage } from '@/pages/CreateJobPage';
import { FeedPage } from '@/pages/FeedPage';
import { JobApplicantsPage } from '@/pages/JobApplicantsPage';
import { JobDetailsPage } from '@/pages/JobDetailsPage';
import { LoginPage } from '@/pages/LoginPage';
import { MyApplicationsPage } from '@/pages/MyApplicationsPage';
import { NetworkPage } from '@/pages/NetworkPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { PublicProfilePage } from '@/pages/PublicProfilePage';
import { RecommendedJobsPage } from '@/pages/RecommendedJobsPage';
import { RecruiterCompaniesPage } from '@/pages/RecruiterCompaniesPage';
import { RecruiterDashboardPage } from '@/pages/RecruiterDashboardPage';
import { SignupPage } from '@/pages/SignupPage';
import { StudentDashboardPage } from '@/pages/StudentDashboardPage';
import { useGetMeQuery } from '@/store/authApi';

export function App() {
  // Check existing HTTP-only cookie session on initial load
  useGetMeQuery();

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RoleRedirect />} />

        <Route element={<PublicOnlyRoute />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path="/feed" element={<FeedPage />} />
            <Route path="/network" element={<NetworkPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/profile/:userId" element={<PublicProfilePage />} />
            <Route path="/companies/:id" element={<CompanyDetailsPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['STUDENT']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/student" element={<StudentDashboardPage />} />
            <Route path="/student/jobs/:id" element={<JobDetailsPage />} />
            <Route path="/student/recommended" element={<RecommendedJobsPage />} />
            <Route path="/student/applications" element={<MyApplicationsPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute allowedRoles={['RECRUITER']} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/recruiter" element={<RecruiterDashboardPage />} />
            <Route path="/recruiter/companies" element={<RecruiterCompaniesPage />} />
            <Route path="/recruiter/jobs/new" element={<CreateJobPage />} />
            <Route
              path="/recruiter/jobs/:id/applications"
              element={<JobApplicantsPage />}
            />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster />
    </BrowserRouter>
  );
}

export default App;
