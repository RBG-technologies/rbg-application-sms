import React, { useEffect, useState, useCallback } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Stack,
  Chip,
  Button,
  CircularProgress,
  Alert,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import SchoolIcon from '@mui/icons-material/School';
import ClassIcon from '@mui/icons-material/Class';
import PaymentsIcon from '@mui/icons-material/Payments';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import QuizIcon from '@mui/icons-material/Quiz';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import RefreshIcon from '@mui/icons-material/Refresh';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardApi } from '../api/dashboardApi';
import eligibilityApi from '../api/eligibilityApi';
import { courseApi } from '../api/courseApi';
import { batchApi } from '../api/batchApi';
import { Course } from '../types/course';
import { Batch } from '../types/batch';
import { EligibilitySummary } from '../types/eligibility';
import {
  DashboardFilter,
  DashboardSummary,
  AttendanceAnalytics,
  ExamAnalytics,
  FeeAnalytics,
  RecentActivity,
  ManagementAnalytics,
} from '../types/dashboard';
import { DashboardFilterBar } from '../components/dashboard/DashboardFilterBar';
import { DashboardKpiCard } from '../components/dashboard/DashboardKpiCard';
import { QuickActionsBar } from '../components/dashboard/QuickActionsBar';
import { DashboardNotificationsWidget } from '../components/dashboard/DashboardNotificationsWidget';
import { AttendanceSection } from '../components/dashboard/AttendanceSection';
import { ExamSection } from '../components/dashboard/ExamSection';
import { FeeSection } from '../components/dashboard/FeeSection';
import { RecentActivitySection } from '../components/dashboard/RecentActivitySection';
import { ManagementAnalyticsSection } from '../components/dashboard/ManagementAnalyticsSection';
import { formatCurrency, formatPercentage } from '../utils/formatters';

export const DashboardPage: React.FC = () => {
  const { user, hasPermission, hasRole } = useAuth();
  const isSuperAdmin = hasRole('SUPER_ADMIN');
  const navigate = useNavigate();

  // Filter state
  const [filter, setFilter] = useState<DashboardFilter>({});
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);

  // Analytics states
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [attendanceData, setAttendanceData] = useState<AttendanceAnalytics | null>(null);
  const [examData, setExamData] = useState<ExamAnalytics | null>(null);
  const [feeData, setFeeData] = useState<FeeAnalytics | null>(null);
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [eligibilitySummary, setEligibilitySummary] = useState<EligibilitySummary | null>(null);
  const [managementData, setManagementData] = useState<ManagementAnalytics | null>(null);

  // Loading & Error states
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Load course and batch dropdown metadata
  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const [cRes, bRes] = await Promise.all([
          courseApi.getCourses({ active: true, size: 100 }),
          batchApi.getBatches({ size: 100 }),
        ]);
        setCourses(cRes.data?.content || []);
        setBatches(bRes.data?.content || []);
      } catch (err) {
        console.error('Failed to load filter metadata:', err);
      }
    };
    fetchMetadata();
  }, []);

  // Fetch all authorized dashboard metrics
  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const promises: Promise<any>[] = [
        dashboardApi.getSummary(filter).then(setSummary),
      ];

      if (isSuperAdmin) {
        promises.push(
          dashboardApi.getRecentActivity(15).then(setActivities).catch(() => setActivities([]))
        );
      } else {
        setActivities([]);
      }

      if (hasPermission('ATTENDANCE_VIEW')) {
        promises.push(
          dashboardApi.getAttendanceAnalytics(filter).then(setAttendanceData).catch((e) => {
            console.warn('Attendance analytics error:', e);
            setAttendanceData(null);
          })
        );
      }

      if (hasPermission('EXAM_VIEW') || hasPermission('RESULT_VIEW')) {
        promises.push(
          dashboardApi.getExamAnalytics(filter).then(setExamData).catch((e) => {
            console.warn('Exam analytics error:', e);
            setExamData(null);
          })
        );
      }

      if (hasPermission('FEE_VIEW') || hasPermission('PAYMENT_VIEW')) {
        promises.push(
          dashboardApi.getFeeAnalytics(filter).then(setFeeData).catch((e) => {
            console.warn('Fee analytics error:', e);
            setFeeData(null);
          })
        );
      }

      if (hasPermission('ELIGIBILITY_VIEW')) {
        promises.push(
          eligibilityApi.getEligibilitySummary({
            courseId: filter.courseId,
            batchId: filter.batchId,
            context: 'GENERAL',
          }).then(setEligibilitySummary).catch((e) => {
            console.warn('Eligibility summary error:', e);
            setEligibilitySummary(null);
          })
        );
      }

      promises.push(
        dashboardApi.getManagementAnalytics().then(setManagementData).catch((e) => {
          console.warn('Management analytics error:', e);
          setManagementData(null);
        })
      );

      await Promise.all(promises);
    } catch (err: any) {
      console.error('Dashboard load failed:', err);
      setError(err.response?.data?.message || 'Unable to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [filter, hasPermission, isSuperAdmin]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleResetFilter = () => {
    setFilter({});
  };

  return (
    <Box sx={{ pb: 6 }}>
      {/* Welcome Banner */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, sm: 3.5 },
          borderRadius: 3,
          background: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 50%, #0369a1 100%)',
          color: '#ffffff',
          mb: 3,
        }}
      >
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'center', md: 'center' }}
          spacing={2.5}
          useFlexGap
        >
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2.5}
            alignItems="center"
            sx={{ minWidth: 0, flex: 1, textAlign: { xs: 'center', sm: 'left' } }}
          >
            <Box
              component="img"
              src="/rbg-emblem.png"
              alt="RBG Technologies Logo"
              sx={{
                width: { xs: 68, sm: 84 },
                height: { xs: 68, sm: 84 },
                borderRadius: '50%',
                objectFit: 'cover',
                boxShadow: '0 0 30px rgba(56, 189, 248, 0.5)',
                border: '2.5px solid rgba(56, 189, 248, 0.45)',
                flexShrink: 0,
              }}
            />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h4" fontWeight={800} gutterBottom sx={{ fontSize: { xs: '1.5rem', sm: '2rem', md: '2.125rem' }, letterSpacing: -0.5, lineHeight: 1.2 }}>
                RBG Technologies Dashboard
              </Typography>
              <Typography variant="body1" sx={{ color: '#e0f2fe', fontWeight: 500 }}>
                Student Management System — System Overview & Quick Navigation
              </Typography>
              <Typography variant="caption" sx={{ color: '#bae6fd', display: 'block', mt: 0.5 }}>
                Overview of institute performance across courses, batches, attendance, exams, and financials.
              </Typography>
            </Box>
          </Stack>
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            alignItems="center"
            flexWrap="wrap"
            sx={{ flexShrink: 0 }}
          >
            {user?.roles?.map((role) => (
              <Chip
                key={role}
                label={role}
                icon={<VerifiedUserIcon style={{ color: '#ffffff' }} />}
                sx={{ bgcolor: 'rgba(255, 255, 255, 0.2)', color: '#ffffff', fontWeight: 700 }}
              />
            ))}
            <Button
              variant="contained"
              size="small"
              startIcon={<RefreshIcon />}
              onClick={loadDashboardData}
              disabled={loading}
              sx={{
                bgcolor: 'var(--rbg-bg-surface)',
                color: 'var(--rbg-text-primary)',
                border: '1px solid var(--rbg-border-strong)',
                fontWeight: 700,
                textTransform: 'none',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                '&:hover': { bgcolor: 'var(--rbg-bg-muted)' },
              }}
            >
              Refresh
            </Button>
          </Stack>
        </Stack>
      </Paper>

      {/* Quick Actions Shortcuts */}
      <QuickActionsBar />

      {/* Filter Bar */}
      <DashboardFilterBar
        filter={filter}
        onFilterChange={setFilter}
        onReset={handleResetFilter}
        courses={courses}
        batches={batches}
        loading={loading}
      />

      {/* Global Error Banner with Retry */}
      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3, borderRadius: 2 }}
          action={
            <Button color="inherit" size="small" onClick={loadDashboardData}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* Loading Spinner */}
      {loading && !summary && (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 8 }}>
          <CircularProgress size={48} />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            Loading institute analytics...
          </Typography>
        </Box>
      )}

      {/* Primary KPI Cards Grid */}
      {summary && (
        <Box sx={{ mb: 4 }}>
          <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)" sx={{ mb: 2 }}>
            Institute Key Performance Indicators
          </Typography>

          <Grid container spacing={2.5}>
            {/* Student KPIs */}
            {summary.students && (
              <>
                <Grid item xs={12} sm={6} md={3}>
                  <DashboardKpiCard
                    title="Total Students"
                    value={summary.students.totalStudents}
                    subtitle={`Active: ${summary.students.activeStudents} | Inactive: ${summary.students.inactiveStudents}`}
                    icon={<PeopleIcon />}
                    color="var(--rbg-text-accent)"
                    badge={`${summary.students.activeStudents} Active`}
                    onClick={() => navigate('/students')}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <DashboardKpiCard
                    title="Active Students"
                    value={summary.students.activeStudents}
                    subtitle={`Placed: ${summary.students.placedStudents} | Completed: ${summary.students.completedStudents}`}
                    icon={<PeopleIcon />}
                    color="var(--rbg-text-accent)"
                    onClick={() => navigate('/students')}
                  />
                </Grid>
              </>
            )}

            {/* Courses & Batches KPIs */}
            {summary.courses && (
              <Grid item xs={12} sm={6} md={3}>
                <DashboardKpiCard
                  title="Courses"
                  value={summary.courses.totalCourses}
                  subtitle={`Active: ${summary.courses.activeCourses} | Inactive: ${summary.courses.inactiveCourses}`}
                  icon={<SchoolIcon />}
                  color="#7c3aed"
                  onClick={() => navigate('/courses')}
                />
              </Grid>
            )}

            {summary.batches && (
              <Grid item xs={12} sm={6} md={3}>
                <DashboardKpiCard
                  title="Active Batches"
                  value={summary.batches.activeBatches}
                  subtitle={`Total Batches: ${summary.batches.totalBatches}`}
                  icon={<ClassIcon />}
                  color="#0d9488"
                  badge={`${summary.batches.plannedBatches} Planned`}
                  onClick={() => navigate('/batches')}
                />
              </Grid>
            )}

            {/* Fees KPIs (if authorized) */}
            {summary.fees && (
              <>
                <Grid item xs={12} sm={6} md={3}>
                  <DashboardKpiCard
                    title="Fees Collected"
                    value={formatCurrency(summary.fees.totalCollected)}
                    subtitle={`Total: ${formatCurrency(summary.fees.totalFees)}`}
                    icon={<PaymentsIcon />}
                    color="#16a34a"
                    onClick={() => navigate('/fees')}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <DashboardKpiCard
                    title="Outstanding Dues"
                    value={formatCurrency(summary.fees.totalOutstanding)}
                    subtitle={`Overdue: ${formatCurrency(summary.fees.totalOverdue)}`}
                    icon={<PaymentsIcon />}
                    color="#d97706"
                    onClick={() => navigate('/fees')}
                  />
                </Grid>
              </>
            )}

            {/* Attendance & Exams Summary (if authorized) */}
            {summary.attendance && (
              <Grid item xs={12} sm={6} md={3}>
                <DashboardKpiCard
                  title="Attendance Rate"
                  value={formatPercentage(summary.attendance.overallPercentage)}
                  subtitle={`Present: ${summary.attendance.presentCount} | Absent: ${summary.attendance.absentCount}`}
                  icon={<EventAvailableIcon />}
                  color="#059669"
                  badge={`${summary.attendance.leaveCount} Leaves`}
                  onClick={() => navigate('/attendance')}
                />
              </Grid>
            )}

            {summary.jobGuarantee && (
              <Grid item xs={12} sm={6} md={3}>
                <DashboardKpiCard
                  title="Job Guarantee"
                  value={summary.jobGuarantee.totalEnrolled}
                  subtitle={`Active: ${summary.jobGuarantee.activeEnrolled} Enrolled`}
                  icon={<WorkspacePremiumIcon />}
                  color="#b45309"
                  badge="Job Guarantee Program"
                />
              </Grid>
            )}

            {summary.exams && (
              <Grid item xs={12} sm={6} md={3}>
                <DashboardKpiCard
                  title="Exam Average Score"
                  value={formatPercentage(summary.exams.averageScore)}
                  subtitle={`Passed: ${summary.exams.passedStudents} | Failed: ${summary.exams.failedStudents}`}
                  icon={<QuizIcon />}
                  color="#4f46e5"
                  badge={`${summary.exams.totalExams} Total Exams`}
                  onClick={() => navigate('/exams')}
                />
              </Grid>
            )}
          </Grid>
        </Box>
      )}

      {/* Eligibility Engine Overview Widget */}
      {hasPermission('ELIGIBILITY_VIEW') && eligibilitySummary && (
        <Box sx={{ mb: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <FactCheckIcon color="primary" />
              <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)">
                Student Program & Activity Eligibility Overview
              </Typography>
            </Stack>
            <Button
              size="small"
              variant="outlined"
              color="primary"
              onClick={() => navigate('/eligibility')}
              sx={{ textTransform: 'none', fontWeight: 600 }}
            >
              Open Eligibility Console
            </Button>
          </Box>

          <Grid container spacing={2.5}>
            <Grid item xs={12} sm={6} md={3}>
              <DashboardKpiCard
                title="Eligible Students"
                value={eligibilitySummary.eligibleCount}
                subtitle={`Out of ${eligibilitySummary.totalEvaluated} students evaluated`}
                icon={<VerifiedUserIcon />}
                color="#16a34a"
                badge="All Rules Passed"
                onClick={() => navigate('/eligibility')}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <DashboardKpiCard
                title="Not Eligible"
                value={eligibilitySummary.notEligibleCount}
                subtitle="Disqualified on one or more rules"
                icon={<FactCheckIcon />}
                color="#dc2626"
                badge="Issues Detected"
                onClick={() => navigate('/eligibility')}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <DashboardKpiCard
                title="Attendance Shortfalls"
                value={eligibilitySummary.attendanceFailures ?? eligibilitySummary.attendanceFailureCount ?? 0}
                subtitle={`Below ${eligibilitySummary.requiredAttendancePercentage}% minimum requirement`}
                icon={<EventAvailableIcon />}
                color="#d97706"
                onClick={() => navigate('/eligibility')}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <DashboardKpiCard
                title="Pending Fee Balances"
                value={eligibilitySummary.feeFailures ?? eligibilitySummary.feeFailureCount ?? 0}
                subtitle="Students with balance dues > ₹0"
                icon={<PaymentsIcon />}
                color="#7c3aed"
                onClick={() => navigate('/eligibility')}
              />
            </Grid>
          </Grid>
        </Box>
      )}

      {/* Courses & Batches Operational Tables */}
      {summary && (summary.courses || summary.batches) && (
        <Grid container spacing={3} sx={{ mb: 4 }}>
          {/* Course-wise Student Distribution */}
          {summary.courses && (
            <Grid item xs={12} md={5}>
              <Card sx={{ height: '100%', borderRadius: 3, border: '1px solid var(--rbg-border)' }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)" gutterBottom>
                    Course Enrollment Distribution
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                    Student counts enrolled per training program
                  </Typography>

                  <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2 }}>
                    <Table size="small">
                      <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Course</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Students</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {summary.courses.courseDistribution && summary.courses.courseDistribution.length > 0 ? (
                          summary.courses.courseDistribution.map((cd) => (
                            <TableRow key={cd.courseId || cd.courseName} hover>
                              <TableCell sx={{ fontWeight: 600 }}>{cd.courseName}</TableCell>
                              <TableCell align="right" sx={{ fontWeight: 700, color: 'var(--rbg-text-accent)' }}>
                                {cd.studentCount}
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={2} align="center" sx={{ color: 'text.secondary', py: 3 }}>
                              No course records found
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </Card>
            </Grid>
          )}

          {/* Batches Overview */}
          {summary.batches && (
            <Grid item xs={12} md={7}>
              <Card sx={{ height: '100%', borderRadius: 3, border: '1px solid var(--rbg-border)' }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)" gutterBottom>
                    Batches Overview
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                    Active and planned student training batches
                  </Typography>

                  <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2 }}>
                    <Table size="small">
                      <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Batch</TableCell>
                          <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Course</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Students</TableCell>
                          <TableCell align="center" sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Status</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {summary.batches.batchList && summary.batches.batchList.length > 0 ? (
                          summary.batches.batchList.slice(0, 6).map((b) => (
                            <TableRow
                              key={b.batchId}
                              hover
                              sx={{ cursor: 'pointer' }}
                              onClick={() => navigate('/batches')}
                            >
                              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-accent)' }}>
                                Batch #{b.batchNumber}
                              </TableCell>
                              <TableCell>{b.courseName}</TableCell>
                              <TableCell align="right" sx={{ fontWeight: 700 }}>
                                {b.studentCount}
                              </TableCell>
                              <TableCell align="center">
                                <Chip
                                  label={b.status}
                                  size="small"
                                  color={b.status === 'ACTIVE' ? 'success' : b.status === 'PLANNED' ? 'info' : 'default'}
                                  sx={{ fontWeight: 700, height: 22 }}
                                />
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={4} align="center" sx={{ color: 'text.secondary', py: 3 }}>
                              No batch records found
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </Card>
            </Grid>
          )}
        </Grid>
      )}

      {/* Attendance Analytics Section (Permission Protected) */}
      {hasPermission('ATTENDANCE_VIEW') && (
        <AttendanceSection data={attendanceData} loading={loading && !attendanceData} />
      )}

      {/* Examination Performance Section (Permission Protected) */}
      {(hasPermission('EXAM_VIEW') || hasPermission('RESULT_VIEW')) && (
        <ExamSection data={examData} loading={loading && !examData} />
      )}

      {/* Fees & Payment Analytics Section (Permission Protected) */}
      {(hasPermission('FEE_VIEW') || hasPermission('PAYMENT_VIEW')) && (
        <FeeSection data={feeData} loading={loading && !feeData} />
      )}

      {/* Notifications & Announcements Overview */}
      <Box sx={{ mb: 3 }}>
        <DashboardNotificationsWidget />
      </Box>

      {/* Management & Operations Analytics (Phase 20) */}
      <ManagementAnalyticsSection data={managementData} loading={loading && !managementData} />

      {/* Recent Institute Activities Section (Super Admin Only) */}
      {isSuperAdmin && (
        <RecentActivitySection activities={activities} loading={loading && activities.length === 0} />
      )}
    </Box>
  );
};
