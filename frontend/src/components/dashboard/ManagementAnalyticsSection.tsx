import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Grid,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Chip,
  LinearProgress,
  Tooltip,
} from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WorkIcon from '@mui/icons-material/Work';
import HighlightOffIcon from '@mui/icons-material/HighlightOff';
import SchoolIcon from '@mui/icons-material/School';
import GroupsIcon from '@mui/icons-material/Groups';
import { ManagementAnalytics } from '../../types/dashboard';
import { formatCurrency, formatPercentage } from '../../utils/formatters';

interface ManagementAnalyticsSectionProps {
  data: ManagementAnalytics | null;
  loading: boolean;
}

export const ManagementAnalyticsSection: React.FC<ManagementAnalyticsSectionProps> = ({
  data,
  loading,
}) => {
  if (loading || !data) {
    return null;
  }

  const getOccupancyColor = (pct: number) => {
    if (pct >= 100) return 'error';
    if (pct >= 80) return 'warning';
    return 'success';
  };

  return (
    <Box sx={{ mt: 4 }}>
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2.5 }}>
        <TrendingUpIcon sx={{ color: 'var(--rbg-text-accent)', fontSize: 28 }} />
        <Box>
          <Typography variant="h5" fontWeight={700} color="var(--rbg-text-primary)">
            Management & Operations Analytics
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Institute-wide completion rates, cohort placement tracking, course performance benchmarks, and batch seat utilization.
          </Typography>
        </Box>
      </Stack>

      {/* KPI Cards */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {/* Completion Rate */}
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 2.5, border: '1px solid #bfdbfe', bgcolor: 'var(--rbg-bg-soft-blue)' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Tooltip title="Calculation: Completed Students / (Completed + Dropped + Placed + Active) * 100">
                    <Typography variant="caption" fontWeight={700} color="var(--rbg-text-accent)" sx={{ cursor: 'help' }}>
                      COMPLETION RATE ⓘ
                    </Typography>
                  </Tooltip>
                  <Typography variant="h4" fontWeight={800} color="var(--rbg-text-accent)" sx={{ mt: 0.5 }}>
                    {formatPercentage(data.completionRate)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {data.completedStudents} graduated students
                  </Typography>
                </Box>
                <CheckCircleIcon sx={{ fontSize: 40, color: '#3b82f6' }} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Placement Rate */}
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 2.5, border: '1px solid #bbf7d0', bgcolor: 'var(--rbg-bg-soft-green)' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Tooltip title="Calculation: Placed Students / Total Enrolled Students * 100">
                    <Typography variant="caption" fontWeight={700} color="#15803d" sx={{ cursor: 'help' }}>
                      PLACEMENT RATE ⓘ
                    </Typography>
                  </Tooltip>
                  <Typography variant="h4" fontWeight={800} color="#166534" sx={{ mt: 0.5 }}>
                    {formatPercentage(data.placementRate)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {data.placedStudents} placed candidates
                  </Typography>
                </Box>
                <WorkIcon sx={{ fontSize: 40, color: '#22c55e' }} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Dropout Rate */}
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 2.5, border: '1px solid #fecaca', bgcolor: 'var(--rbg-bg-soft-red)' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Tooltip title="Calculation: Dropped Students / Total Students * 100">
                    <Typography variant="caption" fontWeight={700} color="#b91c1c" sx={{ cursor: 'help' }}>
                      DROPOUT RATE ⓘ
                    </Typography>
                  </Tooltip>
                  <Typography variant="h4" fontWeight={800} color="#991b1b" sx={{ mt: 0.5 }}>
                    {formatPercentage(data.dropoutRate)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {data.droppedStudents} dropped out
                  </Typography>
                </Box>
                <HighlightOffIcon sx={{ fontSize: 40, color: '#ef4444' }} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Active Students */}
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 2.5, border: '1px solid var(--rbg-border)', bgcolor: 'var(--rbg-bg-surface)' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="caption" fontWeight={700} color="text.secondary">
                    ACTIVE ENROLLMENTS
                  </Typography>
                  <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)" sx={{ mt: 0.5 }}>
                    {data.activeStudents}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    of {data.totalStudents} total registrations
                  </Typography>
                </Box>
                <GroupsIcon sx={{ fontSize: 40, color: '#64748b' }} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Course Performance Comparison & Batch Occupancy */}
      <Grid container spacing={3}>
        {/* Course Performance */}
        <Grid item xs={12} lg={6}>
          <Paper sx={{ p: 2.5, borderRadius: 2.5, border: '1px solid var(--rbg-border)' }}>
            <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <SchoolIcon color="primary" fontSize="small" />
              Academic Course Performance Comparison
            </Typography>
            {(!data.courseSummaries || data.courseSummaries.length === 0) ? (
              <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                No active courses to display.
              </Typography>
            ) : (
              <TableContainer>
                <Table size="small">
                  <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Course</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="center">Students</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="center">Avg Att %</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="center">Avg Exam</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="right">Fees Collected</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.courseSummaries.map((c) => (
                      <TableRow key={c.courseId} hover>
                        <TableCell sx={{ fontWeight: 600, color: 'var(--rbg-text-accent)' }}>
                          {c.courseName}
                        </TableCell>
                        <TableCell align="center">
                          <Chip label={`${c.activeStudents} / ${c.totalStudents}`} size="small" sx={{ fontWeight: 600, height: 20 }} />
                        </TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700, color: c.averageAttendance >= 75 ? '#16a34a' : '#dc2626' }}>
                          {c.averageAttendance ? `${c.averageAttendance.toFixed(1)}%` : '—'}
                        </TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700, color: c.averageExamScore >= 65 ? '#16a34a' : '#ea580c' }}>
                          {c.averageExamScore ? `${c.averageExamScore.toFixed(1)}%` : '—'}
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, color: '#16a34a' }}>
                          {formatCurrency(c.totalFeesCollected)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>
        </Grid>

        {/* Batch Occupancy Summary */}
        <Grid item xs={12} lg={6}>
          <Paper sx={{ p: 2.5, borderRadius: 2.5, border: '1px solid var(--rbg-border)' }}>
            <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
              <GroupsIcon color="primary" fontSize="small" />
              Batch Capacity & Trainer Operational Workload
            </Typography>
            {(!data.batchOccupancies || data.batchOccupancies.length === 0) ? (
              <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                No active batches to display.
              </Typography>
            ) : (
              <TableContainer sx={{ maxHeight: 320 }}>
                <Table size="small" stickyHeader>
                  <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Batch</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Trainer</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Occupancy</TableCell>
                      <TableCell sx={{ fontWeight: 700 }} align="center">Avail.</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.batchOccupancies.map((b) => (
                      <TableRow key={b.batchId} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight={700} color="var(--rbg-text-accent)">
                            #{b.batchNumber} {b.batchName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {b.courseName}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={500}>
                            {b.trainerName || 'Unassigned'}
                          </Typography>
                        </TableCell>
                        <TableCell sx={{ minWidth: 120 }}>
                          <Stack direction="row" justifyContent="space-between" alignItems="center">
                            <Typography variant="caption" fontWeight={700}>
                              {b.enrolledStudents}/{b.maxCapacity}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {b.occupancyPercentage.toFixed(0)}%
                            </Typography>
                          </Stack>
                          <LinearProgress
                            variant="determinate"
                            value={Math.min(b.occupancyPercentage, 100)}
                            color={getOccupancyColor(b.occupancyPercentage)}
                            sx={{ height: 6, borderRadius: 3, mt: 0.5 }}
                          />
                        </TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700, color: b.availableSeats <= 3 ? '#dc2626' : '#2563eb' }}>
                          {b.availableSeats}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={b.status}
                            size="small"
                            color={b.status === 'ACTIVE' ? 'success' : 'default'}
                            sx={{ fontWeight: 700, fontSize: '0.65rem', height: 18 }}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default ManagementAnalyticsSection;
