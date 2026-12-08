import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import {
  ArrowUpRight,
  CalendarCheck,
  ClipboardList,
  Layers,
  Megaphone,
  RefreshCw,
  UserCheck,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardApi } from '../api/dashboardApi';
import eligibilityApi from '../api/eligibilityApi';
import { studentApi } from '../api/studentApi';
import { onlineExamApi } from '../api/onlineExamApi';
import { batchApi } from '../api/batchApi';
import { announcementApi } from '../api/announcementApi';
import { AttendanceAnalytics, DashboardSummary } from '../types/dashboard';
import { EligibilitySummary } from '../types/eligibility';
import { Student } from '../types/student';
import { OnlineExamSummary } from '../types/exam';
import { Batch } from '../types/batch';
import { Announcement } from '../types/notification';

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
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
};

export const DashboardPage: React.FC = () => {
  const { user, hasPermission } = useAuth();
  const navigate = useNavigate();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [todayAttendance, setTodayAttendance] = useState<AttendanceAnalytics | null>(null);
  const [eligibilitySummary, setEligibilitySummary] = useState<EligibilitySummary | null>(null);
  const [recentStudents, setRecentStudents] = useState<Student[]>([]);
  const [activities, setActivities] = useState<UpcomingActivityItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const todayIso = new Date().toISOString().split('T')[0];
  const currentDateLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const tasks: Promise<void>[] = [
        dashboardApi.getSummary().then(setSummary),
      ];

      if (hasPermission('ATTENDANCE_VIEW')) {
        tasks.push(
          dashboardApi
            .getAttendanceAnalytics({ fromDate: todayIso, toDate: todayIso })
            .then(setTodayAttendance)
            .catch(() => setTodayAttendance(null))
        );
      }

      if (hasPermission('ELIGIBILITY_VIEW')) {
        tasks.push(
          eligibilityApi
            .getEligibilitySummary({ context: 'GENERAL' })
            .then(setEligibilitySummary)
            .catch(() => setEligibilitySummary(null))
        );
      }

      if (hasPermission('STUDENT_VIEW')) {
        tasks.push(
          studentApi
            .getStudents({ page: 0, size: 5, sortBy: 'id', sortDir: 'desc' })
            .then((res) => setRecentStudents(res.data?.content || []))
            .catch(() => setRecentStudents([]))
        );
      }

      const collectedActivities: UpcomingActivityItem[] = [];

      if (hasPermission('EXAM_VIEW')) {
        tasks.push(
          onlineExamApi
            .getExams({ page: 0, size: 6, sortBy: 'examDate', sortDir: 'asc' })
            .then((res) => {
              const exams: OnlineExamSummary[] = res.data?.content || [];
              exams
                .filter((ex) => ex.status !== 'CANCELLED' && ex.examDate >= todayIso)
                .slice(0, 3)
                .forEach((ex) => {
                  collectedActivities.push({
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
        tasks.push(
          batchApi
            .getBatches({ page: 0, size: 8, sortBy: 'startDate', sortDir: 'asc' })
            .then((res) => {
              const batches: Batch[] = res.data?.content || [];
              const upcomingOrActive = batches.filter(
                (b) => b.status === 'PLANNED' || b.status === 'ACTIVE'
              );
              upcomingOrActive.slice(0, 2).forEach((b) => {
                collectedActivities.push({
                  id: `batch-${b.id}`,
                  category: 'Batch',
                  title: `${b.batchName} (#${b.batchNumber})`,
                  subtitle: `${b.courseName}${b.timing ? ` · ${b.timing}` : ''}`,
                  dateLabel: b.status === 'PLANNED' ? `Starts ${formatShortDate(b.startDate)}` : 'Active session',
                  path: '/batches',
                });
              });
            })
            .catch(() => undefined)
        );
      }

      tasks.push(
        announcementApi
          .getActiveAnnouncements()
          .then((list: Announcement[]) => {
            (list || []).slice(0, 2).forEach((ann) => {
              collectedActivities.push({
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

      await Promise.all(tasks);
      setActivities(collectedActivities.slice(0, 6));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to load dashboard overview.');
    } finally {
      setLoading(false);
    }
  }, [hasPermission, todayIso]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const totalMarkedToday =
    (todayAttendance?.summary?.presentCount || 0) +
    (todayAttendance?.summary?.absentCount || 0) +
    (todayAttendance?.summary?.leaveCount || 0);

  const todayAttendancePct =
    totalMarkedToday > 0
      ? Math.round(todayAttendance?.summary?.overallPercentage || 0)
      : Math.round(summary?.attendance?.overallPercentage || 0);

  const summaryCards = [
    {
      label: 'Total Students',
      value: summary?.students?.totalStudents ?? 0,
      support: `${summary?.students?.activeStudents ?? 0} active enrolled`,
      icon: <Users size={20} strokeWidth={1.9} color="#36534F" />,
      iconBg: '#E8F0F0',
      path: hasPermission('STUDENT_VIEW') ? '/students' : undefined,
    },
    {
      label: 'Active Batches',
      value: summary?.batches?.activeBatches ?? 0,
      support: `${summary?.batches?.totalBatches ?? 0} total cohorts`,
      icon: <Layers size={20} strokeWidth={1.9} color="#36534F" />,
      iconBg: '#E8F0F0',
      path: hasPermission('BATCH_VIEW') ? '/batches' : undefined,
    },
    {
      label: "Today's Attendance",
      value: `${todayAttendancePct}%`,
      support:
        totalMarkedToday > 0
          ? `${todayAttendance?.summary?.presentCount ?? 0} present today`
          : 'Overall institute average',
      icon: <CalendarCheck size={20} strokeWidth={1.9} color="#947119" />,
      iconBg: '#FBF7EB',
      path: hasPermission('ATTENDANCE_VIEW') ? '/attendance' : undefined,
    },
    {
      label: 'Interview Eligible Students',
      value: eligibilitySummary ? eligibilitySummary.eligibleCount : '—',
      support: eligibilitySummary
        ? `of ${eligibilitySummary.totalEvaluated} evaluated`
        : 'Eligibility overview',
      icon: <UserCheck size={20} strokeWidth={1.9} color="#2F7A5E" />,
      iconBg: '#EAF4EF',
      path: hasPermission('ELIGIBILITY_VIEW') ? '/eligibility' : undefined,
    },
  ];

  const getActivityStyle = (category: UpcomingActivityItem['category']) => {
    switch (category) {
      case 'Exam':
        return {
          icon: <ClipboardList size={16} color="#947119" />,
          bg: '#FBF7EB',
          chipColor: '#947119',
        };
      case 'Batch':
        return {
          icon: <Layers size={16} color="#36534F" />,
          bg: '#E8F0F0',
          chipColor: '#36534F',
        };
      default:
        return {
          icon: <Megaphone size={16} color="#2F7A5E" />,
          bg: '#EAF4EF',
          chipColor: '#2F7A5E',
        };
    }
  };

  return (
    <Box sx={{ pb: 4, maxWidth: 1320, mx: 'auto' }}>
      {/* Clean Welcome Header */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        spacing={2}
        mb={3.5}
      >
        <Box>
          <Typography
            variant="h4"
            fontWeight={700}
            sx={{ color: '#344A47', fontSize: { xs: '1.5rem', sm: '1.75rem' } }}
          >
            Welcome back, {user?.fullName || user?.username}!
          </Typography>
          <Typography variant="body2" sx={{ color: '#84918F', mt: 0.4 }}>
            {currentDateLabel} · Student Management System
          </Typography>
        </Box>

        <Button
          variant="outlined"
          size="small"
          startIcon={loading ? <CircularProgress size={14} sx={{ color: '#344A47' }} /> : <RefreshCw size={14} />}
          onClick={loadDashboard}
          disabled={loading}
          sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
        >
          Refresh
        </Button>
      </Stack>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 3, borderRadius: '14px' }}
          action={
            <Button size="small" color="inherit" onClick={loadDashboard}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* Four Compact Balanced Summary Cards */}
      <Grid container spacing={2.5} mb={3.5}>
        {summaryCards.map((card) => (
          <Grid item xs={12} sm={6} lg={3} key={card.label}>
            <Card
              onClick={() => card.path && navigate(card.path)}
              sx={{
                height: '100%',
                cursor: card.path ? 'pointer' : 'default',
                '&:hover': card.path
                  ? {
                      transform: 'translateY(-2px)',
                      boxShadow: '0 8px 24px rgba(52, 74, 71, 0.08)',
                    }
                  : undefined,
              }}
            >
              <CardContent sx={{ p: 2.75 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" mb={2}>
                  <Box
                    sx={{
                      width: 42,
                      height: 42,
                      borderRadius: '12px',
                      bgcolor: card.iconBg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {card.icon}
                  </Box>
                  {card.path && <ArrowUpRight size={16} color="#84918F" />}
                </Stack>

                {loading && !summary ? (
                  <Skeleton width={80} height={38} />
                ) : (
                  <Typography
                    variant="h4"
                    fontWeight={700}
                    sx={{ color: '#344A47', fontSize: '1.85rem', lineHeight: 1.15 }}
                  >
                    {card.value}
                  </Typography>
                )}

                <Typography variant="body2" fontWeight={600} sx={{ color: '#344A47', mt: 0.75 }}>
                  {card.label}
                </Typography>
                <Typography variant="caption" sx={{ color: '#84918F', display: 'block', mt: 0.25 }}>
                  {card.support}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Main Content: Strictly Two Clean Sections */}
      <Grid container spacing={3}>
        {/* Recent Students */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                <Box>
                  <Typography variant="subtitle1" fontWeight={700} color="#344A47">
                    Recent Students
                  </Typography>
                  <Typography variant="caption" color="#84918F">
                    Latest 5 student enrollments
                  </Typography>
                </Box>
                {hasPermission('STUDENT_VIEW') && (
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => navigate('/students')}
                  >
                    View all
                  </Button>
                )}
              </Stack>

              <Divider sx={{ mb: 1.5 }} />

              {loading && recentStudents.length === 0 ? (
                <Stack spacing={1.5} py={1}>
                  {[1, 2, 3, 4].map((n) => (
                    <Skeleton key={n} height={54} variant="rounded" sx={{ borderRadius: '12px' }} />
                  ))}
                </Stack>
              ) : recentStudents.length === 0 ? (
                <Box sx={{ py: 6, textAlign: 'center' }}>
                  <Typography variant="body2" color="#84918F">
                    No student enrollments recorded yet.
                  </Typography>
                </Box>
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
                        py: 1.35,
                        px: 1.25,
                        borderRadius: '12px',
                        cursor: 'pointer',
                        transition: 'background-color 0.15s ease',
                        '&:hover': { bgcolor: '#F5F9F8' },
                      }}
                    >
                      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
                        <Avatar
                          sx={{
                            width: 36,
                            height: 36,
                            bgcolor: '#E8F0F0',
                            color: '#36534F',
                            fontWeight: 700,
                            fontSize: '0.85rem',
                            flexShrink: 0,
                          }}
                        >
                          {student.fullName.charAt(0).toUpperCase()}
                        </Avatar>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="body2" fontWeight={600} color="#344A47" noWrap>
                            {student.fullName}
                          </Typography>
                          <Typography variant="caption" color="#84918F" noWrap sx={{ display: 'block' }}>
                            {student.studentCode} · {student.batchName || `Batch #${student.batchNumber}`}
                          </Typography>
                        </Box>
                      </Stack>

                      <Typography
                        variant="caption"
                        fontWeight={600}
                        color="#84918F"
                        sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                      >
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
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                <Box>
                  <Typography variant="subtitle1" fontWeight={700} color="#344A47">
                    Upcoming Activities
                  </Typography>
                  <Typography variant="caption" color="#84918F">
                    Examinations, batch sessions & announcements
                  </Typography>
                </Box>
                {hasPermission('EXAM_VIEW') && (
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => navigate('/exams')}
                  >
                    Schedule
                  </Button>
                )}
              </Stack>

              <Divider sx={{ mb: 1.5 }} />

              {loading && activities.length === 0 ? (
                <Stack spacing={1.5} py={1}>
                  {[1, 2, 3, 4].map((n) => (
                    <Skeleton key={n} height={54} variant="rounded" sx={{ borderRadius: '12px' }} />
                  ))}
                </Stack>
              ) : activities.length === 0 ? (
                <Box sx={{ py: 6, textAlign: 'center' }}>
                  <Typography variant="body2" color="#84918F">
                    No upcoming examinations, batch sessions, or announcements right now.
                  </Typography>
                </Box>
              ) : (
                <Stack divider={<Divider flexItem />} spacing={0.5}>
                  {activities.map((item) => {
                    const style = getActivityStyle(item.category);
                    return (
                      <Box
                        key={item.id}
                        onClick={() => navigate(item.path)}
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 1.5,
                          py: 1.35,
                          px: 1.25,
                          borderRadius: '12px',
                          cursor: 'pointer',
                          transition: 'background-color 0.15s ease',
                          '&:hover': { bgcolor: '#F5F9F8' },
                        }}
                      >
                        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
                          <Box
                            sx={{
                              width: 36,
                              height: 36,
                              borderRadius: '12px',
                              bgcolor: style.bg,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {style.icon}
                          </Box>
                          <Box sx={{ minWidth: 0 }}>
                            <Stack direction="row" spacing={1} alignItems="center">
                              <Typography variant="body2" fontWeight={600} color="#344A47" noWrap>
                                {item.title}
                              </Typography>
                              <Chip
                                label={item.category}
                                size="small"
                                sx={{
                                  height: 20,
                                  fontSize: '0.68rem',
                                  bgcolor: style.bg,
                                  color: style.chipColor,
                                }}
                              />
                            </Stack>
                            <Typography variant="caption" color="#84918F" noWrap sx={{ display: 'block' }}>
                              {item.subtitle}
                            </Typography>
                          </Box>
                        </Stack>

                        <Typography
                          variant="caption"
                          fontWeight={600}
                          color="#84918F"
                          sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                        >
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
    </Box>
  );
};
