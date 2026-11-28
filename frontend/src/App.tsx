import React from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { AppShell } from '@/components/ui/AppShell';
import { LandingPage } from '@/pages/LandingPage';
import { AuthPage } from '@/pages/AuthPage';
import { BrandSystemPage } from '@/pages/BrandSystemPage';
import { DashboardPage } from '@/pages/app/DashboardPage';
import { CoursesPage } from '@/pages/app/CoursesPage';
import { UploadsPage } from '@/pages/app/UploadsPage';
import { TopicMapPage } from '@/pages/app/TopicMapPage';
import { AssessmentsPage } from '@/pages/app/AssessmentsPage';
import { MasteryPage } from '@/pages/app/MasteryPage';
import { LearningPathPage } from '@/pages/app/LearningPathPage';
import { PracticePage } from '@/pages/app/PracticePage';
import { AnalyticsPage } from '@/pages/app/AnalyticsPage';
import { SettingsPage } from '@/pages/app/SettingsPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--text-muted)]">
        Loading Samajhai workspace...
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }
  return <>{children}</>;
}

function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--bg-canvas)] px-4 text-center space-y-4">
      <h1 className="font-heading text-4xl font-extrabold">404 — Page not found</h1>
      <p className="text-sm text-[var(--text-secondary)]">
        The learning path you requested does not exist.
      </p>
      <Link
        to="/"
        className="rounded-xl bg-[var(--brand-primary)] px-5 py-2.5 text-sm font-semibold text-white"
      >
        Return to Samajhai
      </Link>
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <MotionConfig reducedMotion="user">
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/brand" element={<BrandSystemPage />} />

              <Route
                path="/app"
                element={
                  <ProtectedRoute>
                    <AppShell />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/app/dashboard" replace />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="courses" element={<CoursesPage />} />
                <Route path="uploads" element={<UploadsPage />} />
                <Route path="topic-map" element={<TopicMapPage />} />
                <Route path="assessments" element={<AssessmentsPage />} />
                <Route path="mastery" element={<MasteryPage />} />
                <Route path="learning-path" element={<LearningPathPage />} />
                <Route path="practice" element={<PracticePage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </MotionConfig>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
