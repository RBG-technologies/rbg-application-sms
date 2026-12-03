import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme, CssBaseline, Box, Typography, Paper, CircularProgress } from '@mui/material';
import ConstructionIcon from '@mui/icons-material/Construction';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MainLayout } from './layouts/MainLayout';

// Route-based Lazy Loading for Production Performance
const LoginPage = React.lazy(() => import('./pages/LoginPage').then(m => ({ default: m.LoginPage })));
const DashboardPage = React.lazy(() => import('./pages/DashboardPage').then(m => ({ default: m.DashboardPage })));
const ProfilePage = React.lazy(() => import('./pages/ProfilePage').then(m => ({ default: m.ProfilePage })));
const UsersPage = React.lazy(() => import('./pages/UsersPage').then(m => ({ default: m.UsersPage })));
const CourseListPage = React.lazy(() => import('./pages/courses/CourseListPage').then(m => ({ default: m.CourseListPage })));
const BatchListPage = React.lazy(() => import('./pages/batches/BatchListPage').then(m => ({ default: m.BatchListPage })));
const StudentListPage = React.lazy(() => import('./pages/students/StudentListPage').then(m => ({ default: m.StudentListPage })));
const AddStudentPage = React.lazy(() => import('./pages/students/AddStudentPage').then(m => ({ default: m.AddStudentPage })));
const StudentDetailsPage = React.lazy(() => import('./pages/students/StudentDetailsPage').then(m => ({ default: m.StudentDetailsPage })));
const AttendancePage = React.lazy(() => import('./pages/attendance/AttendancePage').then(m => ({ default: m.AttendancePage })));
const UnauthorizedPage = React.lazy(() => import('./pages/UnauthorizedPage').then(m => ({ default: m.UnauthorizedPage })));
const QuestionBankPage = React.lazy(() => import('./pages/questionBank/QuestionBankPage').then(m => ({ default: m.QuestionBankPage })));
const QuestionFormPage = React.lazy(() => import('./pages/questionBank/QuestionFormPage').then(m => ({ default: m.QuestionFormPage })));
const ExamListPage = React.lazy(() => import('./pages/exams/ExamListPage').then(m => ({ default: m.ExamListPage })));
const ExamFormPage = React.lazy(() => import('./pages/exams/ExamFormPage').then(m => ({ default: m.ExamFormPage })));
const ExamQuestionsPage = React.lazy(() => import('./pages/exams/ExamQuestionsPage').then(m => ({ default: m.ExamQuestionsPage })));
const ExamPreviewPage = React.lazy(() => import('./pages/exams/ExamPreviewPage').then(m => ({ default: m.ExamPreviewPage })));
const ExamResultsPage = React.lazy(() => import('./pages/exams/ExamResultsPage').then(m => ({ default: m.ExamResultsPage })));
const EvaluateAttemptPage = React.lazy(() => import('./pages/exams/EvaluateAttemptPage').then(m => ({ default: m.EvaluateAttemptPage })));
const MyExamsPage = React.lazy(() => import('./pages/myExams/MyExamsPage').then(m => ({ default: m.MyExamsPage })));
const TakeExamPage = React.lazy(() => import('./pages/myExams/TakeExamPage').then(m => ({ default: m.TakeExamPage })));
const MyResultsPage = React.lazy(() => import('./pages/myResults/MyResultsPage').then(m => ({ default: m.MyResultsPage })));
const FeeListPage = React.lazy(() => import('./pages/fees/FeeListPage').then(m => ({ default: m.FeeListPage })));
const CreateFeePage = React.lazy(() => import('./pages/fees/CreateFeePage').then(m => ({ default: m.CreateFeePage })));
const BatchFeeAssignPage = React.lazy(() => import('./pages/fees/BatchFeeAssignPage').then(m => ({ default: m.BatchFeeAssignPage })));
const FeeDetailsPage = React.lazy(() => import('./pages/fees/FeeDetailsPage').then(m => ({ default: m.FeeDetailsPage })));
const PaymentListPage = React.lazy(() => import('./pages/fees/PaymentListPage').then(m => ({ default: m.PaymentListPage })));
const PaymentReceiptPage = React.lazy(() => import('./pages/fees/PaymentReceiptPage').then(m => ({ default: m.PaymentReceiptPage })));
const StudentFeesSelfPage = React.lazy(() => import('./pages/fees/StudentFeesSelfPage').then(m => ({ default: m.StudentFeesSelfPage })));
const ReportsPage = React.lazy(() => import('./pages/ReportsPage').then(m => ({ default: m.ReportsPage })));
const EligibilityPage = React.lazy(() => import('./pages/eligibility/EligibilityPage').then(m => ({ default: m.EligibilityPage })));
const SettingsPage = React.lazy(() => import('./pages/settings/SettingsPage').then(m => ({ default: m.SettingsPage })));
const AuditLogsPage = React.lazy(() => import('./pages/audit/AuditLogsPage').then(m => ({ default: m.AuditLogsPage })));
const NotificationsPage = React.lazy(() => import('./pages/notifications/NotificationsPage').then(m => ({ default: m.NotificationsPage })));
const AnnouncementsPage = React.lazy(() => import('./pages/announcements/AnnouncementsPage').then(m => ({ default: m.AnnouncementsPage })));
const FeeRemindersPage = React.lazy(() => import('./pages/notifications/FeeRemindersPage').then(m => ({ default: m.FeeRemindersPage })));
const LowAttendanceAlertsPage = React.lazy(() => import('./pages/notifications/LowAttendanceAlertsPage').then(m => ({ default: m.LowAttendanceAlertsPage })));
const FollowUpsPage = React.lazy(() => import('./pages/followups/FollowUpsPage').then(m => ({ default: m.FollowUpsPage })));

// Smooth Page Loader for lazy route loading
const PageFallbackLoader: React.FC = () => (
  <Box
    sx={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '60vh',
      gap: 2,
    }}
  >
    <CircularProgress size={40} sx={{ color: '#1e40af' }} />
    <Typography variant="body2" color="text.secondary">
      Loading...
    </Typography>
  </Box>
);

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

const RootRedirect: React.FC = () => {
  const { user } = useAuth();
  const isStudentOnly = user?.roles?.includes('STUDENT') &&
    !user?.roles?.some(r => ['SUPER_ADMIN', 'ADMIN', 'TRAINER', 'ACCOUNTS', 'COUNSELLOR', 'PLACEMENT', 'VIEWER'].includes(r));
  return <Navigate to={isStudentOnly ? "/my-exams" : "/dashboard"} replace />;
};

export const App: React.FC = () => {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AuthProvider>
          <React.Suspense fallback={<PageFallbackLoader />}>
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
                <Route path="/" element={<RootRedirect />} />
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute requiredPermission="DASHBOARD_VIEW">
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />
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
                path="/follow-ups"
                element={
                  <ProtectedRoute requiredPermission="FOLLOW_UP_VIEW">
                    <FollowUpsPage />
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
                path="/eligibility"
                element={
                  <ProtectedRoute requiredPermission="ELIGIBILITY_VIEW">
                    <EligibilityPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reports"
                element={
                  <ProtectedRoute requiredPermission="REPORT_VIEW">
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <ProtectedRoute requiredPermission="SYSTEM_SETTINGS">
                    <SettingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/audit-logs"
                element={
                  <ProtectedRoute requiredPermission="AUDIT_LOG_VIEW">
                    <AuditLogsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/notifications"
                element={
                  <ProtectedRoute requiredPermission="NOTIFICATION_VIEW">
                    <NotificationsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/announcements"
                element={
                  <ProtectedRoute requiredPermission="ANNOUNCEMENT_VIEW">
                    <AnnouncementsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/fee-reminders"
                element={
                  <ProtectedRoute requiredPermission="FEE_VIEW">
                    <FeeRemindersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/low-attendance"
                element={
                  <ProtectedRoute requiredPermission="ATTENDANCE_VIEW">
                    <LowAttendanceAlertsPage />
                  </ProtectedRoute>
                }
              />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </React.Suspense>
      </AuthProvider>
    </BrowserRouter>
    </ThemeProvider>
  );
};

export default App;
