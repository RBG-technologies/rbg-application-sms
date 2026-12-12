import React, { useEffect, useState } from 'react';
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
  IconButton,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import QuizIcon from '@mui/icons-material/Quiz';
import AssignmentIcon from '@mui/icons-material/Assignment';
import BookmarkIcon from '@mui/icons-material/Bookmark';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VideoCallIcon from '@mui/icons-material/VideoCall';
import CampaignIcon from '@mui/icons-material/Campaign';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { studentMaterialApi, studentPortalApi } from '../../api/materialApi';
import { CourseMaterial, StudentDashboardOverview } from '../../types/material';
import { MaterialViewerDialog } from '../../components/materials/MaterialViewerDialog';

export const StudentDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStudentId = searchParams.get('studentId') ? Number(searchParams.get('studentId')) : undefined;
  const [previewStudentId, setPreviewStudentId] = useState<number | undefined>(initialStudentId);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState<StudentDashboardOverview | null>(null);
  const [viewerTarget, setViewerTarget] = useState<CourseMaterial | null>(null);

  useEffect(() => {
    loadOverview(previewStudentId);
  }, [previewStudentId]);

  const loadOverview = async (studentIdOverride?: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await studentPortalApi.getOverview(studentIdOverride);
      setOverview(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to load student learning overview.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleBookmark = async (m: CourseMaterial) => {
    try {
      await studentMaterialApi.setBookmark(m.id, !m.bookmarked);
      loadOverview();
    } catch {
      // fail-safe
    }
  };

  if (loading) {
    return (
      <Box sx={{ py: 8, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
        <CircularProgress />
        <Typography variant="body2" color="text.secondary">Loading your learning dashboard...</Typography>
      </Box>
    );
  }

  if (error || !overview) {
    return <Alert severity="error">{error || 'Student dashboard unavailable.'}</Alert>;
  }

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <Box>
      {overview.previewMode && (
        <Paper
          elevation={0}
          sx={{
            p: 2,
            mb: 2.5,
            borderRadius: 2.5,
            bgcolor: 'var(--rbg-bg-soft-blue)',
            border: '1px solid #bfdbfe',
          }}
        >
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={2}>
            <Box>
              <Typography variant="subtitle2" fontWeight={700} color="var(--rbg-text-accent)">
                Super Admin Preview Mode — Student Learning Portal
              </Typography>
              <Typography variant="caption" color="var(--rbg-text-accent)">
                {overview.previewStudents && overview.previewStudents.length > 0
                  ? 'Select any student below to preview their dashboard, assigned materials, attendance, and classes.'
                  : 'Enroll a student in Students -> Add Student to preview live student portal data.'}
              </Typography>
            </Box>
            {overview.previewStudents && overview.previewStudents.length > 0 && (
              <TextField
                select
                size="small"
                label="Preview Student"
                value={overview.studentId || ''}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  setPreviewStudentId(id);
                  setSearchParams({ studentId: String(id) });
                }}
                sx={{ minWidth: { xs: '100%', sm: 280 }, bgcolor: 'var(--rbg-bg-surface)' }}
              >
                {overview.previewStudents.map((ps) => (
                  <MenuItem key={ps.studentId} value={ps.studentId}>
                    {ps.studentCode} - {ps.fullName} ({ps.courseName})
                  </MenuItem>
                ))}
              </TextField>
            )}
          </Stack>
        </Paper>
      )}

      {/* A. Welcome Section */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, sm: 3.5 },
          mb: 3,
          borderRadius: 3,
          background: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 55%, #0284c7 100%)',
          color: '#ffffff',
        }}
      >
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={2}>
          <Stack direction="row" spacing={2} alignItems="center">
            <Avatar sx={{ width: 56, height: 56, bgcolor: 'rgba(255,255,255,0.2)', fontSize: '1.4rem', fontWeight: 700, border: '2px solid rgba(255,255,255,0.4)' }}>
              {overview.studentName.charAt(0).toUpperCase()}
            </Avatar>
            <Box>
              <Typography variant="caption" sx={{ color: '#bae6fd', fontWeight: 600 }}>
                {todayFormatted}
              </Typography>
              <Typography variant="h5" fontWeight={800} sx={{ lineHeight: 1.25 }}>
                Welcome back, {overview.studentName}!
              </Typography>
              <Typography variant="body2" sx={{ color: '#e0f2fe', mt: 0.25 }}>
                {overview.courseName || 'Course Enrolled'}
                {overview.batchName ? ` · Batch #${overview.batchNumber} (${overview.batchName})` : ''}
              </Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Chip label={overview.studentCode} sx={{ bgcolor: 'rgba(255,255,255,0.18)', color: '#fff', fontWeight: 700 }} />
            <Button
              variant="contained"
              size="small"
              onClick={() => navigate(overview.previewMode && overview.studentId ? `/materials?studentId=${overview.studentId}` : '/materials')}
              sx={{
                bgcolor: 'var(--rbg-bg-surface)',
                color: 'var(--rbg-text-primary)',
                border: '1px solid var(--rbg-border-strong)',
                fontWeight: 700,
                textTransform: 'none',
                '&:hover': { bgcolor: 'var(--rbg-bg-muted)' },
              }}
            >
              Browse Materials
            </Button>
          </Stack>
        </Stack>
      </Paper>

      {/* B. My Learning Overview (4 Clean Cards Only) */}
      <Grid container spacing={2.5} mb={3}>
        <Grid item xs={12} sm={6} lg={3}>
          <Card elevation={0} sx={{ borderRadius: 2.5, border: '1px solid var(--rbg-border)', height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">COURSE PROGRESS</Typography>
                <MenuBookIcon color="primary" fontSize="small" />
              </Stack>
              <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)">
                {overview.courseProgressPercentage}%
              </Typography>
              <LinearProgress
                variant="determinate"
                value={overview.courseProgressPercentage}
                sx={{ mt: 1.25, mb: 0.75, height: 6, borderRadius: 3 }}
              />
              <Typography variant="caption" color="text.secondary">
                {overview.completedTopicsCount} completed · {overview.pendingTopicsCount} pending topics
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} lg={3}>
          <Card elevation={0} sx={{ borderRadius: 2.5, border: '1px solid var(--rbg-border)', height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">ATTENDANCE</Typography>
                <EventAvailableIcon sx={{ color: '#0d9488' }} fontSize="small" />
              </Stack>
              <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)">
                {overview.attendancePercentage}%
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                {overview.presentDays} / {overview.totalAttendanceDays} sessions attended
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} lg={3}>
          <Card
            elevation={0}
            onClick={() => navigate('/my-exams')}
            sx={{ borderRadius: 2.5, border: '1px solid var(--rbg-border)', height: '100%', cursor: 'pointer', '&:hover': { borderColor: '#3b82f6' } }}
          >
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">UPCOMING EXAMS</Typography>
                <QuizIcon sx={{ color: 'var(--rbg-text-accent)' }} fontSize="small" />
              </Stack>
              <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)">
                {overview.upcomingExamsCount}
              </Typography>
              <Typography variant="caption" color="primary" fontWeight={600} sx={{ display: 'block', mt: 1 }}>
                Avg Score: {overview.overallExamAveragePercent}% →
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} lg={3}>
          <Card
            elevation={0}
            onClick={() => navigate('/my-assignments')}
            sx={{ borderRadius: 2.5, border: '1px solid var(--rbg-border)', height: '100%', cursor: 'pointer', '&:hover': { borderColor: '#3b82f6' } }}
          >
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                <Typography variant="caption" fontWeight={700} color="text.secondary">PENDING ASSIGNMENTS</Typography>
                <AssignmentIcon sx={{ color: '#d97706' }} fontSize="small" />
              </Stack>
              <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)">
                {overview.pendingAssignmentsCount}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                View tasks & deadlines →
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* C. Recent Materials + Continue Learning */}
        <Grid item xs={12} lg={7}>
          <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2.5, border: '1px solid var(--rbg-border)', mb: 3 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)">
                Recent Materials
              </Typography>
              <Button size="small" onClick={() => navigate('/materials')} sx={{ textTransform: 'none', fontWeight: 600 }}>
                All Materials
              </Button>
            </Stack>

            {overview.recentMaterials.length === 0 ? (
              <Typography variant="body2" color="text.secondary" py={2}>
                No study materials assigned to your batch yet.
              </Typography>
            ) : (
              <Stack divider={<Divider />} spacing={1.5}>
                {overview.recentMaterials.map((m) => (
                  <Stack key={m.id} direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={1.5} py={0.5}>
                    <Box sx={{ minWidth: 0 }}>
                      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                        <Typography variant="subtitle2" fontWeight={700} color="var(--rbg-text-primary)">
                          {m.title}
                        </Typography>
                        {m.isNew && <Chip size="small" label="NEW" color="info" sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700 }} />}
                        <Chip size="small" label={m.materialType} variant="outlined" sx={{ height: 20, fontSize: '0.68rem' }} />
                      </Stack>
                      <Typography variant="caption" color="text.secondary">
                        {m.subject || m.courseName} · Uploaded {new Date(m.createdAt).toLocaleDateString()}
                      </Typography>
                    </Box>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <IconButton size="small" onClick={() => handleToggleBookmark(m)} color={m.bookmarked ? 'warning' : 'default'}>
                        {m.bookmarked ? <BookmarkIcon fontSize="small" /> : <BookmarkBorderIcon fontSize="small" />}
                      </IconButton>
                      <Button
                        size="small"
                        variant="contained"
                        startIcon={<VisibilityIcon />}
                        onClick={() => setViewerTarget(m)}
                        sx={{ bgcolor: '#1e40af', textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}
                      >
                        View Material
                      </Button>
                    </Stack>
                  </Stack>
                ))}
              </Stack>
            )}
          </Paper>

          {/* Recently Viewed / Continue Learning + Topic Progress */}
          <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2.5, border: '1px solid var(--rbg-border)' }}>
            <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)" mb={1.5}>
              My Learning Progress & Continue Learning
            </Typography>
            {overview.completedTopics.length > 0 || overview.pendingTopics.length > 0 ? (
              <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap mb={2}>
                {overview.completedTopics.slice(0, 6).map((t) => (
                  <Chip key={t} size="small" icon={<CheckCircleOutlineIcon />} label={t} color="success" variant="outlined" />
                ))}
                {overview.pendingTopics.slice(0, 6).map((t) => (
                  <Chip key={t} size="small" label={t} variant="outlined" />
                ))}
              </Stack>
            ) : null}

            {overview.recentlyViewedMaterials.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                Open any assigned material to track your learning progress automatically.
              </Typography>
            ) : (
              <Stack spacing={1.25}>
                {overview.recentlyViewedMaterials.slice(0, 4).map((m) => (
                  <Stack key={m.id} direction="row" justifyContent="space-between" alignItems="center" sx={{ p: 1.25, borderRadius: 2, bgcolor: 'var(--rbg-bg-subtle)' }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" fontWeight={700} noWrap>{m.title}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Last viewed: {m.lastViewedAt ? new Date(m.lastViewedAt).toLocaleDateString() : 'Recently'}
                      </Typography>
                    </Box>
                    <Button size="small" onClick={() => setViewerTarget(m)} sx={{ textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}>
                      Continue Learning
                    </Button>
                  </Stack>
                ))}
              </Stack>
            )}
          </Paper>
        </Grid>

        {/* D. Upcoming Classes & E. Recent Announcements + Exam Trend */}
        <Grid item xs={12} lg={5}>
          <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2.5, border: '1px solid var(--rbg-border)', mb: 3 }}>
            <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)" mb={1.5}>
              Upcoming Classes
            </Typography>
            {overview.upcomingClasses.length === 0 ? (
              <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'var(--rbg-bg-subtle)' }}>
                <Typography variant="body2" fontWeight={600} color="var(--rbg-text-primary)">
                  {overview.batchName ? `Batch #${overview.batchNumber} Regular Schedule` : 'Batch Schedule'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {overview.batchTiming ? `Timing: ${overview.batchTiming}` : 'No ad-hoc live sessions scheduled.'}
                  {overview.trainerName ? ` · Trainer: ${overview.trainerName}` : ''}
                </Typography>
              </Box>
            ) : (
              <Stack spacing={1.5}>
                {overview.upcomingClasses.map((cls) => (
                  <Box key={cls.id} sx={{ p: 1.5, borderRadius: 2, border: '1px solid var(--rbg-border)' }}>
                    <Typography variant="subtitle2" fontWeight={700}>{cls.topic}</Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                      {cls.sessionDate} · {cls.startTime} - {cls.endTime} · Trainer: {cls.trainerName || overview.trainerName || 'Faculty'}
                    </Typography>
                    {cls.meetingUrl && (
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<VideoCallIcon />}
                        href={cls.meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        sx={{ mt: 1, textTransform: 'none' }}
                      >
                        Join Live Class
                      </Button>
                    )}
                  </Box>
                ))}
              </Stack>
            )}
          </Paper>

          <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2.5, border: '1px solid var(--rbg-border)', mb: 3 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
              <Stack direction="row" spacing={1} alignItems="center">
                <CampaignIcon color="primary" fontSize="small" />
                <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)">Recent Announcements</Typography>
              </Stack>
              <Button size="small" onClick={() => navigate('/announcements')} sx={{ textTransform: 'none' }}>View All</Button>
            </Stack>
            {overview.recentAnnouncements.length === 0 ? (
              <Typography variant="body2" color="text.secondary">No active announcements.</Typography>
            ) : (
              <Stack spacing={1.25}>
                {overview.recentAnnouncements.map((a) => (
                  <Box key={a.id} sx={{ p: 1.5, borderRadius: 2, bgcolor: 'var(--rbg-bg-subtle)', borderLeft: '3px solid #1e40af' }}>
                    <Typography variant="subtitle2" fontWeight={700}>{a.title}</Typography>
                    <Typography variant="caption" color="text.secondary">{a.message}</Typography>
                  </Box>
                ))}
              </Stack>
            )}
          </Paper>

          {overview.examPerformanceTrends.length > 0 && (
            <Paper elevation={0} sx={{ p: 2.5, borderRadius: 2.5, border: '1px solid var(--rbg-border)' }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <TrendingUpIcon color="primary" fontSize="small" />
                  <Typography variant="h6" fontWeight={700}>Exam Performance</Typography>
                </Stack>
                <Button size="small" onClick={() => navigate('/my-results')} sx={{ textTransform: 'none' }}>Results</Button>
              </Stack>
              <Stack spacing={1}>
                {overview.examPerformanceTrends.slice(0, 4).map((p) => (
                  <Stack key={p.attemptId} direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" fontWeight={600} noWrap sx={{ maxWidth: '65%' }}>{p.examName}</Typography>
                    <Chip size="small" label={`${p.percentage}% (${p.result})`} color={p.result === 'PASS' ? 'success' : 'error'} variant="outlined" />
                  </Stack>
                ))}
              </Stack>
            </Paper>
          )}
        </Grid>
      </Grid>

      <MaterialViewerDialog
        open={Boolean(viewerTarget)}
        materialId={viewerTarget?.id || null}
        materialTitle={viewerTarget?.title}
        fileName={viewerTarget?.fileName}
        onClose={() => { setViewerTarget(null); loadOverview(); }}
      />
    </Box>
  );
};

