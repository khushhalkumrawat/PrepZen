import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import MainLayout from "./components/layout/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import Dashboard from "./pages/Dashboard";
import StudyMaterial from "./pages/StudyMaterial";
import DailyPractice from "./pages/DailyPractice";
import DoubtSolver from "./pages/DoubtSolver";
import MockTests from "./pages/MockTests";
import TestAttempt from "./pages/TestAttempt";
import TestResult from "./pages/TestResult";
import PerformanceAnalysis from "./pages/PerformanceAnalysis";
import StudyPlanPage from "./pages/StudyPlanPage";
import TestHistory from "./pages/TestHistory";
import TestReview from "./pages/TestReview";
import AuthPage from "./pages/AuthPage";
import AdminQuestions from "./pages/AdminQuestions";
import { getStudent } from "./services/auth";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Authentication pages */}
        <Route path="/login" element={<AuthPage />} />

        <Route
          path="/register"
          element={<Navigate to="/login?mode=register" replace />}
        />

        {/* Main website - Public access */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/materials" element={<StudyMaterial />} />
          <Route path="/dpp" element={<DailyPractice />} />
          <Route path="/doubts" element={<DoubtSolver />} />
          <Route path="/study-plan" element={<StudyPlanPage />} />

          {/* Login required */}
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

          {/* Admin only */}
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
    </BrowserRouter>
  );
}