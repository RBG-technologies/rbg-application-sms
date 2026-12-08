import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import ClassOutlinedIcon from '@mui/icons-material/ClassOutlined';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import QuizOutlinedIcon from '@mui/icons-material/QuizOutlined';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardApi } from '../api/dashboardApi';
import eligibilityApi from '../api/eligibilityApi';
import { studentApi } from '../api/studentApi';
import { onlineExamApi } from '../api/onlineExamApi';
import { batchApi } from '../api/batchApi';
import { announcementApi } from '../api/announcementApi';
import { AttendanceAnalytics, DashboardSummary, RecentActivity } from '../types/dashboard';
import { EligibilitySummary } from '../types/eligibility';
import { Student } from '../types/student';
import { OnlineExamSummary } from '../types/exam';
import { Batch } from '../types/batch';
import { Announcement } from '../types/notification';
import { RecentActivitySection } from '../components/dashboard/RecentActivitySection';

interface UpcomingActivityItem {
  id: string;
  category: 'Exam' | 'Batch' | 'Announcement';
  title: string;
  subtitle: string;
  dateLabel: string;
  path: string;
}

const formatShortDate = (value?: string): string => {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
};

export const DashboardPage: React.FC = () => {
  const { user, hasPermission, hasRole } = useAuth();
  const isSuperAdmin = hasRole('SUPER_ADMIN');
  const navigate = useNavigate();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [todayAttendance, setTodayAttendance] = useState<AttendanceAnalytics | null>(null);
  const [eligibilitySummary, setEligibilitySummary] = useState<EligibilitySummary | null>(null);
  const [recentStudents, setRecentStudents] = useState<Student[]>([]);
  const [upcomingActivities, setUpcomingActivities] = useState<UpcomingActivityItem[]>([]);
  const [auditActivities, setAuditActivities] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const todayIso = new Date().toISOString().split('T')[0];
  const currentDateLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const promises: Promise<void>[] = [
        dashboardApi.getSummary().then(setSummary),
      ];

      if (hasPermission('ATTENDANCE_VIEW')) {
        promises.push(
          dashboardApi
            .getAttendanceAnalytics({ fromDate: todayIso, toDate: todayIso })
            .then(setTodayAttendance)
            .catch(() => setTodayAttendance(null))
        );
      }

      if (hasPermission('ELIGIBILITY_VIEW')) {
        promises.push(
          eligibilityApi
            .getEligibilitySummary({ context: 'GENERAL' })
            .then(setEligibilitySummary)
            .catch(() => setEligibilitySummary(null))
        );
      }

      if (hasPermission('STUDENT_VIEW')) {
        promises.push(
          studentApi
            .getStudents({ page: 0, size: 5, sortBy: 'id', sortDir: 'desc' })
            .then((res) => setRecentStudents(res.data?.content || []))
            .catch(() => setRecentStudents([]))
        );
      }

      const collected: UpcomingActivityItem[] = [];

      if (hasPermission('EXAM_VIEW')) {
        promises.push(
          onlineExamApi
            .getExams({ page: 0, size: 6, sortBy: 'examDate', sortDir: 'asc' })
            .then((res) => {
              const exams: OnlineExamSummary[] = res.data?.content || [];
              exams
                .filter((ex) => ex.status !== 'CANCELLED' && ex.examDate >= todayIso)
                .slice(0, 3)
                .forEach((ex) => {
                  collected.push({
                    id: `exam-${ex.id}`,
                    category: 'Exam',
                    title: ex.examName,
                    subtitle: `${ex.courseName} · Batch #${ex.batchNumber}`,
                    dateLabel: formatShortDate(ex.examDate),
                    path: '/exams',
                  });
                });
            })
            .catch(() => undefined)
        );
      }

      if (hasPermission('BATCH_VIEW')) {
        promises.push(
          batchApi
            .getBatches({ page: 0, size: 8, sortBy: 'startDate', sortDir: 'asc' })
            .then((res) => {
              const batches: Batch[] = res.data?.content || [];
              batches
                .filter((b) => b.status === 'PLANNED' || b.status === 'ACTIVE')
                .slice(0, 2)
                .forEach((b) => {
                  collected.push({
                    id: `batch-${b.id}`,
                    category: 'Batch',
                    title: `${b.batchName} (#${b.batchNumber})`,
                    subtitle: `${b.courseName}${b.timing ? ` · ${b.timing}` : ''}`,
                    dateLabel:
                      b.status === 'PLANNED'
                        ? `Starts ${formatShortDate(b.startDate)}`
                        : 'Active batch',
                    path: '/batches',
                  });
                });
            })
            .catch(() => undefined)
        );
      }

      promises.push(
        announcementApi
          .getActiveAnnouncements()
          .then((list: Announcement[]) => {
            (list || []).slice(0, 2).forEach((ann) => {
              collected.push({
                id: `ann-${ann.id}`,
                category: 'Announcement',
                title: ann.title,
                subtitle: ann.message,
                dateLabel: formatShortDate(ann.publishedAt || ann.createdAt),
                path: '/announcements',
              });
            });
          })
          .catch(() => undefined)
      );

      if (isSuperAdmin) {
        promises.push(
          dashboardApi
            .getRecentActivity(15)
            .then(setAuditActivities)
            .catch(() => setAuditActivities([]))
        );
      } else {
        setAuditActivities([]);
      }

      await Promise.all(promises);
      setUpcomingActivities(collected.slice(0, 6));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [hasPermission, isSuperAdmin, todayIso]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const totalMarkedToday =
    (todayAttendance?.summary?.presentCount || 0) +
    (todayAttendance?.summary?.absentCount || 0) +
    (todayAttendance?.summary?.leaveCount || 0);

  const attendancePct =
    totalMarkedToday > 0
      ? Math.round(todayAttendance?.summary?.overallPercentage || 0)
      : Math.round(summary?.attendance?.overallPercentage || 0);

  const summaryCards = [
    {
      label: 'Total Students',
      value: summary?.students?.totalStudents ?? 0,
      support: `${summary?.students?.activeStudents ?? 0} active students`,
      icon: <PeopleOutlineIcon sx={{ fontSize: 22, color: '#1e40af' }} />,
      iconBg: '#eff6ff',
      path: hasPermission('STUDENT_VIEW') ? '/students' : undefined,
    },
    {
      label: 'Active Batches',
      value: summary?.batches?.activeBatches ?? 0,
      support: `${summary?.batches?.totalBatches ?? 0} total cohorts`,
      icon: <ClassOutlinedIcon sx={{ fontSize: 22, color: '#0284c7' }} />,
      iconBg: '#f0f9ff',
      path: hasPermission('BATCH_VIEW') ? '/batches' : undefined,
    },
    {
      label: "Today's Attendance",
      value: `${attendancePct}%`,
      support:
        totalMarkedToday > 0
          ? `${todayAttendance?.summary?.presentCount ?? 0} present today`
          : 'Overall attendance rate',
      icon: <EventAvailableOutlinedIcon sx={{ fontSize: 22, color: '#059669' }} />,
      iconBg: '#ecfdf5',
      path: hasPermission('ATTENDANCE_VIEW') ? '/attendance' : undefined,
    },
    {
      label: 'Interview Eligible',
      value: eligibilitySummary ? eligibilitySummary.eligibleCount : '—',
      support: eligibilitySummary
        ? `of ${eligibilitySummary.totalEvaluated} evaluated`
        : 'Eligibility overview',
      icon: <FactCheckOutlinedIcon sx={{ fontSize: 22, color: '#1e40af' }} />,
      iconBg: '#eff6ff',
      path: hasPermission('ELIGIBILITY_VIEW') ? '/eligibility' : undefined,
    },
  ];

  const getActivityIcon = (category: UpcomingActivityItem['category']) => {
    switch (category) {
      case 'Exam':
        return { icon: <QuizOutlinedIcon sx={{ fontSize: 18, color: '#1e40af' }} />, bg: '#eff6ff' };
      case 'Batch':
        return { icon: <ClassOutlinedIcon sx={{ fontSize: 18, color: '#0284c7' }} />, bg: '#f0f9ff' };
      default:
        return { icon: <CampaignOutlinedIcon sx={{ fontSize: 18, color: '#059669' }} />, bg: '#ecfdf5' };
    }
  };

  return (
    <Box sx={{ pb: 5, maxWidth: 1280, mx: 'auto' }}>
      {/* Clean Minimal Welcome Header */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, sm: 3 },
          mb: 3,
          borderRadius: 3,
          border: '1px solid #e2e8f0',
          bgcolor: '#ffffff',
        }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          spacing={2}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h5" fontWeight={700} color="#0f172a" sx={{ letterSpacing: -0.3 }}>
              Welcome back, {user?.fullName || user?.username}
            </Typography>
            <Typography variant="body2" color="#64748b" sx={{ mt: 0.4 }}>
              {currentDateLabel} · Student Management System
            </Typography>
          </Box>

          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ flexShrink: 0 }}>
            {user?.roles?.slice(0, 1).map((role) => (
              <Chip
                key={role}
                label={role}
                size="small"
                sx={{
                  bgcolor: '#f1f5f9',
                  color: '#334155',
                  fontWeight: 600,
                  fontSize: '0.72rem',
                }}
              />
            ))}
            <Button
              variant="outlined"
              size="small"
              startIcon={<RefreshIcon fontSize="small" />}
              onClick={loadDashboardData}
              disabled={loading}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                borderColor: '#cbd5e1',
                color: '#1e293b',
                whiteSpace: 'nowrap',
              }}
            >
              Refresh
            </Button>
          </Stack>
        </Stack>
      </Paper>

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

      {/* Four Compact Balanced Summary Cards */}
      <Grid container spacing={2.5} sx={{ mb: 3.5 }}>
        {summaryCards.map((card) => (
          <Grid item xs={12} sm={6} lg={3} key={card.label}>
            <Card
              elevation={0}
              onClick={() => card.path && navigate(card.path)}
              sx={{
                height: '100%',
                borderRadius: 3,
                border: '1px solid #e2e8f0',
                bgcolor: '#ffffff',
                cursor: card.path ? 'pointer' : 'default',
                transition: 'box-shadow 0.2s ease, transform 0.2s ease',
                '&:hover': card.path
                  ? {
                      transform: 'translateY(-2px)',
                      boxShadow: '0 6px 20px rgba(15, 23, 42, 0.06)',
                    }
                  : undefined,
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.75}>
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: 2,
                      bgcolor: card.iconBg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {card.icon}
                  </Box>
                </Stack>

                {loading && !summary ? (
                  <Skeleton width={72} height={36} />
                ) : (
                  <Typography variant="h4" fontWeight={700} color="#0f172a" sx={{ lineHeight: 1.15 }}>
                    {card.value}
                  </Typography>
                )}

                <Typography variant="body2" fontWeight={600} color="#334155" sx={{ mt: 0.75 }}>
                  {card.label}
                </Typography>
                <Typography variant="caption" color="#64748b" sx={{ display: 'block', mt: 0.25 }}>
                  {card.support}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Main Content: Two Clean Lists */}
      <Grid container spacing={3} sx={{ mb: isSuperAdmin ? 3.5 : 0 }}>
        {/* Recent Students */}
        <Grid item xs={12} md={6}>
          <Card elevation={0} sx={{ height: '100%', borderRadius: 3, border: '1px solid #e2e8f0' }}>
            <CardContent sx={{ p: 2.75 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
                <Box>
                  <Typography variant="subtitle1" fontWeight={700} color="#0f172a">
                    Recent Students
                  </Typography>
                  <Typography variant="caption" color="#64748b">
                    Latest 5 student enrollments
                  </Typography>
                </Box>
                {hasPermission('STUDENT_VIEW') && (
                  <Button
                    size="small"
                    endIcon={<ArrowForwardIcon fontSize="small" />}
                    onClick={() => navigate('/students')}
                    sx={{ textTransform: 'none', fontWeight: 600 }}
                  >
                    View all
                  </Button>
                )}
              </Stack>

              <Divider sx={{ mb: 1.5 }} />

              {loading && recentStudents.length === 0 ? (
                <Stack spacing={1.25}>
                  {[1, 2, 3, 4].map((n) => (
                    <Skeleton key={n} height={48} variant="rounded" />
                  ))}
                </Stack>
              ) : recentStudents.length === 0 ? (
                <Typography variant="body2" color="#64748b" align="center" sx={{ py: 5 }}>
                  No recent student enrollments found.
                </Typography>
              ) : (
                <Stack divider={<Divider flexItem />} spacing={0.5}>
                  {recentStudents.slice(0, 5).map((student) => (
                    <Box
                      key={student.id}
                      onClick={() => navigate(`/students/${student.id}`)}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1.5,
                        py: 1.25,
                        px: 1,
                        borderRadius: 2,
                        cursor: 'pointer',
                        '&:hover': { bgcolor: '#f8fafc' },
                      }}
                    >
                      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
                        <Avatar
                          sx={{
                            width: 34,
                            height: 34,
                            bgcolor: '#eff6ff',
                            color: '#1e40af',
                            fontWeight: 700,
                            fontSize: '0.85rem',
                            flexShrink: 0,
                          }}
                        >
                          {student.fullName.charAt(0).toUpperCase()}
                        </Avatar>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="body2" fontWeight={600} color="#0f172a" noWrap>
                            {student.fullName}
                          </Typography>
                          <Typography variant="caption" color="#64748b" noWrap sx={{ display: 'block' }}>
                            {student.studentCode} · {student.batchName || `Batch #${student.batchNumber}`}
                          </Typography>
                        </Box>
                      </Stack>

                      <Typography variant="caption" color="#64748b" sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                        {formatShortDate(student.createdAt)}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Upcoming Activities */}
        <Grid item xs={12} md={6}>
          <Card elevation={0} sx={{ height: '100%', borderRadius: 3, border: '1px solid #e2e8f0' }}>
            <CardContent sx={{ p: 2.75 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
                <Box>
                  <Typography variant="subtitle1" fontWeight={700} color="#0f172a">
                    Upcoming Activities
                  </Typography>
                  <Typography variant="caption" color="#64748b">
                    Examinations, batch sessions & announcements
                  </Typography>
                </Box>
                {hasPermission('EXAM_VIEW') && (
                  <Button
                    size="small"
                    endIcon={<ArrowForwardIcon fontSize="small" />}
                    onClick={() => navigate('/exams')}
                    sx={{ textTransform: 'none', fontWeight: 600 }}
                  >
                    Exams
                  </Button>
                )}
              </Stack>

              <Divider sx={{ mb: 1.5 }} />

              {loading && upcomingActivities.length === 0 ? (
                <Stack spacing={1.25}>
                  {[1, 2, 3, 4].map((n) => (
                    <Skeleton key={n} height={48} variant="rounded" />
                  ))}
                </Stack>
              ) : upcomingActivities.length === 0 ? (
                <Typography variant="body2" color="#64748b" align="center" sx={{ py: 5 }}>
                  No upcoming examinations, batch sessions, or announcements.
                </Typography>
              ) : (
                <Stack divider={<Divider flexItem />} spacing={0.5}>
                  {upcomingActivities.map((item) => {
                    const iconMeta = getActivityIcon(item.category);
                    return (
                      <Box
                        key={item.id}
                        onClick={() => navigate(item.path)}
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 1.5,
                          py: 1.25,
                          px: 1,
                          borderRadius: 2,
                          cursor: 'pointer',
                          '&:hover': { bgcolor: '#f8fafc' },
                        }}
                      >
                        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
                          <Box
                            sx={{
                              width: 34,
                              height: 34,
                              borderRadius: 2,
                              bgcolor: iconMeta.bg,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {iconMeta.icon}
                          </Box>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="body2" fontWeight={600} color="#0f172a" noWrap>
                              {item.title}
                            </Typography>
                            <Typography variant="caption" color="#64748b" noWrap sx={{ display: 'block' }}>
                              {item.category} · {item.subtitle}
                            </Typography>
                          </Box>
                        </Stack>

                        <Typography variant="caption" color="#64748b" sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                          {item.dateLabel}
                        </Typography>
                      </Box>
                    );
                  })}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Recent Institute Activity (Super Admin Only) */}
      {isSuperAdmin && (
        <RecentActivitySection activities={auditActivities} loading={loading && auditActivities.length === 0} />
      )}
    </Box>
  );
};
