import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import MainLayout from "./components/layout/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import { getStudent } from "./services/auth";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const StudyMaterial = lazy(() => import("./pages/StudyMaterial"));
const DailyPractice = lazy(() => import("./pages/DailyPractice"));
const DoubtSolver = lazy(() => import("./pages/DoubtSolver"));
const MockTests = lazy(() => import("./pages/MockTests"));
const TestAttempt = lazy(() => import("./pages/TestAttempt"));
const TestResult = lazy(() => import("./pages/TestResult"));
const PerformanceAnalysis = lazy(
  () => import("./pages/PerformanceAnalysis")
);
const StudyPlanPage = lazy(() => import("./pages/StudyPlanPage"));
const TestHistory = lazy(() => import("./pages/TestHistory"));
const TestReview = lazy(() => import("./pages/TestReview"));
const AuthPage = lazy(() => import("./pages/AuthPage"));
const AdminQuestions = lazy(() => import("./pages/AdminQuestions"));

function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="text-center">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-indigo-400 border-t-transparent" />
        <p className="mt-4 text-sm text-slate-400">
          Preparing your study space...
        </p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/login" element={<AuthPage />} />

          <Route
            path="/register"
            element={<Navigate to="/login?mode=register" replace />}
          />

          <Route element={<MainLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/materials" element={<StudyMaterial />} />
            <Route path="/dpp" element={<DailyPractice />} />
            <Route path="/doubts" element={<DoubtSolver />} />
            <Route path="/study-plan" element={<StudyPlanPage />} />

            <Route
              path="/tests"
              element={
                <ProtectedRoute>
                  <MockTests />
                </ProtectedRoute>
              }
            />

            <Route
              path="/tests/:attemptId"
              element={
                <ProtectedRoute>
                  <TestAttempt />
                </ProtectedRoute>
              }
            />

            <Route
              path="/results/:attemptId"
              element={
                <ProtectedRoute>
                  <TestResult />
                </ProtectedRoute>
              }
            />

            <Route
              path="/results/:attemptId/review"
              element={
                <ProtectedRoute>
                  <TestReview />
                </ProtectedRoute>
              }
            />

            <Route
              path="/analysis"
              element={
                <ProtectedRoute>
                  <PerformanceAnalysis />
                </ProtectedRoute>
              }
            />

            <Route
              path="/test-history"
              element={
                <ProtectedRoute>
                  <TestHistory />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/questions"
              element={
                <ProtectedRoute>
                  {getStudent()?.role === "admin" ? (
                    <AdminQuestions />
                  ) : (
                    <Navigate to="/" replace />
                  )}
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}