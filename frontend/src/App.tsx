import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme, CssBaseline, Box, Typography, Paper } from '@mui/material';
import ConstructionIcon from '@mui/icons-material/Construction';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MainLayout } from './layouts/MainLayout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { UsersPage } from './pages/UsersPage';
import { CourseListPage } from './pages/courses/CourseListPage';
import { BatchListPage } from './pages/batches/BatchListPage';
import { StudentListPage } from './pages/students/StudentListPage';
import { AddStudentPage } from './pages/students/AddStudentPage';
import { StudentDetailsPage } from './pages/students/StudentDetailsPage';
import { AttendancePage } from './pages/attendance/AttendancePage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { QuestionBankPage } from './pages/questionBank/QuestionBankPage';
import { QuestionFormPage } from './pages/questionBank/QuestionFormPage';
import { ExamListPage } from './pages/exams/ExamListPage';
import { ExamFormPage } from './pages/exams/ExamFormPage';
import { ExamQuestionsPage } from './pages/exams/ExamQuestionsPage';
import { ExamPreviewPage } from './pages/exams/ExamPreviewPage';
import { ExamResultsPage } from './pages/exams/ExamResultsPage';
import { EvaluateAttemptPage } from './pages/exams/EvaluateAttemptPage';
import { MyExamsPage } from './pages/myExams/MyExamsPage';
import { TakeExamPage } from './pages/myExams/TakeExamPage';
import { MyResultsPage } from './pages/myResults/MyResultsPage';
import { FeeListPage } from './pages/fees/FeeListPage';
import { CreateFeePage } from './pages/fees/CreateFeePage';
import { BatchFeeAssignPage } from './pages/fees/BatchFeeAssignPage';
import { FeeDetailsPage } from './pages/fees/FeeDetailsPage';
import { PaymentListPage } from './pages/fees/PaymentListPage';
import { PaymentReceiptPage } from './pages/fees/PaymentReceiptPage';
import { StudentFeesSelfPage } from './pages/fees/StudentFeesSelfPage';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1e40af', // Deep institute navy blue
      light: '#3b82f6',
      dark: '#1e3a8a',
    },
    secondary: {
      main: '#0d9488', // Teal accent
    },
    background: {
      default: '#f8fafc',
      paper: '#ffffff',
    },
  },
  typography: {
    fontFamily: '"Inter", "Helvetica", "Arial", sans-serif',
    h4: {
      fontWeight: 700,
    },
    h5: {
      fontWeight: 600,
    },
    h6: {
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 8,
  },
});

// Generic placeholder for modules in upcoming phases (Phases 4-10)
const PlaceholderPage: React.FC<{ title: string; phase: string }> = ({ title, phase }) => (
  <Box sx={{ p: 4 }}>
    <Paper sx={{ p: 5, textAlign: 'center', borderRadius: 3, maxWidth: 600, mx: 'auto', mt: 4 }}>
      <ConstructionIcon sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
      <Typography variant="h5" fontWeight={700} gutterBottom>
        {title} Module
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        This module is scheduled for implementation in <strong>{phase}</strong>.
      </Typography>
      <Typography variant="caption" color="text.secondary">
        Authentication, authorization, and permission enforcement for this route are fully active in Phase 3.
      </Typography>
    </Paper>
  </Box>
);

export const App: React.FC = () => {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />

            {/* Standalone Distraction-Free Exam Screen */}
            <Route
              path="/exam/:attemptId"
              element={
                <ProtectedRoute>
                  <TakeExamPage />
                </ProtectedRoute>
              }
            />

            {/* Protected Routes wrapped in MainLayout */}
            <Route
              element={
                <ProtectedRoute>
                  <MainLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/profile" element={<ProfilePage />} />

              {/* User Management */}
              <Route
                path="/users"
                element={
                  <ProtectedRoute requiredPermission="USER_VIEW">
                    <UsersPage />
                  </ProtectedRoute>
                }
              />

              {/* Course & Batch Management */}
              <Route
                path="/courses"
                element={
                  <ProtectedRoute requiredPermission="COURSE_VIEW">
                    <CourseListPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/batches"
                element={
                  <ProtectedRoute requiredPermission="BATCH_VIEW">
                    <BatchListPage />
                  </ProtectedRoute>
                }
              />
              {/* Student Management */}
              <Route
                path="/students"
                element={
                  <ProtectedRoute requiredPermission="STUDENT_VIEW">
                    <StudentListPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/students/new"
                element={
                  <ProtectedRoute requiredPermission="STUDENT_CREATE">
                    <AddStudentPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/students/:id"
                element={
                  <ProtectedRoute requiredPermission="STUDENT_VIEW">
                    <StudentDetailsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/attendance"
                element={
                  <ProtectedRoute requiredPermission="ATTENDANCE_VIEW">
                    <AttendancePage />
                  </ProtectedRoute>
                }
              />
              {/* Question Bank */}
              <Route
                path="/question-bank"
                element={
                  <ProtectedRoute requiredPermission="QUESTION_VIEW">
                    <QuestionBankPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/question-bank/create"
                element={
                  <ProtectedRoute requiredPermission="QUESTION_CREATE">
                    <QuestionFormPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/question-bank/:id/edit"
                element={
                  <ProtectedRoute requiredPermission="QUESTION_UPDATE">
                    <QuestionFormPage />
                  </ProtectedRoute>
                }
              />

              {/* Online Exam Management */}
              <Route
                path="/exams"
                element={
                  <ProtectedRoute requiredPermission="EXAM_VIEW">
                    <ExamListPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/exams/create"
                element={
                  <ProtectedRoute requiredPermission="EXAM_CREATE">
                    <ExamFormPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/exams/:id/edit"
                element={
                  <ProtectedRoute requiredPermission="EXAM_UPDATE">
                    <ExamFormPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/exams/:id/questions"
                element={
                  <ProtectedRoute requiredPermission="EXAM_UPDATE">
                    <ExamQuestionsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/exams/:id/preview"
                element={
                  <ProtectedRoute requiredPermission="EXAM_VIEW">
                    <ExamPreviewPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/exams/:id/results"
                element={
                  <ProtectedRoute requiredPermission="RESULT_VIEW">
                    <ExamResultsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/exams/:id/evaluate/:attemptId"
                element={
                  <ProtectedRoute requiredPermission="EXAM_EVALUATE">
                    <EvaluateAttemptPage />
                  </ProtectedRoute>
                }
              />

              {/* Student Exam Portal */}
              <Route
                path="/my-exams"
                element={
                  <ProtectedRoute>
                    <MyExamsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-results"
                element={
                  <ProtectedRoute>
                    <MyResultsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/coding"
                element={
                  <ProtectedRoute requiredPermission="CODING_VIEW">
                    <PlaceholderPage title="Coding Assessments" phase="Phase 7" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/assignments"
                element={
                  <ProtectedRoute requiredPermission="ASSIGNMENT_VIEW">
                    <PlaceholderPage title="Assignments" phase="Phase 7" />
                  </ProtectedRoute>
                }
              />
              {/* Fees & Payments Management (Phase 8) */}
              <Route
                path="/fees"
                element={
                  <ProtectedRoute requiredPermission="FEE_VIEW">
                    <FeeListPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/fees/create"
                element={
                  <ProtectedRoute requiredPermission="FEE_CREATE">
                    <CreateFeePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/fees/batch-assign"
                element={
                  <ProtectedRoute requiredPermission="FEE_CREATE">
                    <BatchFeeAssignPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/fees/:id"
                element={
                  <ProtectedRoute requiredPermission="FEE_VIEW">
                    <FeeDetailsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/payments"
                element={
                  <ProtectedRoute requiredPermission="PAYMENT_VIEW">
                    <PaymentListPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/payments/:id/receipt"
                element={
                  <ProtectedRoute>
                    <PaymentReceiptPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-fees"
                element={
                  <ProtectedRoute requiredPermission="STUDENT_FEE_VIEW">
                    <StudentFeesSelfPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/companies"
                element={
                  <ProtectedRoute requiredPermission="COMPANY_VIEW">
                    <PlaceholderPage title="Companies" phase="Phase 9" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/interviews"
                element={
                  <ProtectedRoute requiredPermission="INTERVIEW_VIEW">
                    <PlaceholderPage title="Interviews" phase="Phase 9" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/placement"
                element={
                  <ProtectedRoute requiredPermission="PLACEMENT_VIEW">
                    <PlaceholderPage title="Placements" phase="Phase 9" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/documents"
                element={
                  <ProtectedRoute requiredPermission="DOCUMENT_VIEW">
                    <PlaceholderPage title="Documents" phase="Phase 10" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reports"
                element={
                  <ProtectedRoute requiredPermission="REPORT_VIEW">
                    <PlaceholderPage title="Reports & Analytics" phase="Phase 10" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute requiredPermission="SYSTEM_SETTINGS">
                    <PlaceholderPage title="System Settings" phase="Phase 10" />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
};

export default App;
