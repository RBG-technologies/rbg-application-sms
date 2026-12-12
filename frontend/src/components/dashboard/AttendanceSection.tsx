import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Grid,
  Box,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Paper,
  CircularProgress,
  Alert,
  Tooltip,
} from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import { useNavigate } from 'react-router-dom';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { AttendanceAnalytics } from '../../types/dashboard';
import { formatPercentage } from '../../utils/formatters';

interface AttendanceSectionProps {
  data: AttendanceAnalytics | null;
  loading: boolean;
  error?: string | null;
}

const PIE_COLORS = ['#16a34a', '#dc2626', '#f59e0b']; // Present (green), Absent (red), Leave (amber)

export const AttendanceSection: React.FC<AttendanceSectionProps> = ({
  data,
  loading,
  error,
}) => {
  const navigate = useNavigate();

  if (loading) {
    return (
      <Card sx={{ p: 4, textAlign: 'center', borderRadius: 3, mb: 3 }}>
        <CircularProgress size={36} />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          Loading attendance analytics...
        </Typography>
      </Card>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
        {error}
      </Alert>
    );
  }

  if (!data) return null;

  const { summary, monthlyTrend, lowAttendanceStudents, threshold } = data;

  const pieData = [
    { name: 'Present', value: summary?.presentCount || 0 },
    { name: 'Absent', value: summary?.absentCount || 0 },
    { name: 'Leave', value: summary?.leaveCount || 0 },
  ].filter((d) => d.value > 0);

  const hasData = (summary?.presentCount || 0) + (summary?.absentCount || 0) + (summary?.leaveCount || 0) > 0;

  return (
    <Box sx={{ mb: 4 }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
        <EventAvailableIcon color="primary" />
        <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)">
          Attendance Analytics
        </Typography>
      </Stack>

      <Grid container spacing={3}>
        {/* Attendance Donut / Breakdown */}
        <Grid item xs={12} md={4}>
          <Card sx={{ height: '100%', borderRadius: 3, border: '1px solid var(--rbg-border)' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="subtitle2" fontWeight={700} color="text.secondary" gutterBottom>
                OVERALL ATTENDANCE
              </Typography>

              <Stack direction="row" alignItems="baseline" spacing={1} sx={{ mb: 2 }}>
                <Typography variant="h3" fontWeight={800} color="var(--rbg-text-primary)">
                  {summary ? formatPercentage(summary.overallPercentage) : '0%'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  (Leaves excluded)
                </Typography>
              </Stack>

              {hasData ? (
                <Box sx={{ width: '100%', height: 220 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={75}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {pieData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <RechartsTooltip formatter={(val: number) => [`${val} records`, 'Count']} />
                      <Legend verticalAlign="bottom" height={36} />
                    </PieChart>
                  </ResponsiveContainer>
                </Box>
              ) : (
                <Box sx={{ py: 6, textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    No attendance records for selected filter
                  </Typography>
                </Box>
              )}

              <Stack direction="row" justifyContent="space-around" sx={{ mt: 1, pt: 1.5, borderTop: '1px solid var(--rbg-border)' }}>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary">Present</Typography>
                  <Typography variant="subtitle1" fontWeight={700} color="#16a34a">
                    {summary?.presentCount || 0}
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary">Absent</Typography>
                  <Typography variant="subtitle1" fontWeight={700} color="#dc2626">
                    {summary?.absentCount || 0}
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary">Leave</Typography>
                  <Typography variant="subtitle1" fontWeight={700} color="#f59e0b">
                    {summary?.leaveCount || 0}
                  </Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Monthly Attendance Trend */}
        <Grid item xs={12} md={8}>
          <Card sx={{ height: '100%', borderRadius: 3, border: '1px solid var(--rbg-border)' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="subtitle2" fontWeight={700} color="text.secondary" gutterBottom>
                MONTHLY ATTENDANCE TREND
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                Attendance % progression month over month (excluding holidays/Sundays)
              </Typography>

              {monthlyTrend && monthlyTrend.length > 0 ? (
                <Box sx={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={monthlyTrend} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--rbg-border)" />
                      <XAxis dataKey="monthName" tick={{ fontSize: 12, fill: '#64748b' }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(v) => `${v}%`} />
                      <RechartsTooltip formatter={(val: number) => [`${val}%`, 'Attendance']} />
                      <Line
                        type="monotone"
                        dataKey="attendancePercentage"
                        name="Attendance %"
                        stroke="#1e40af"
                        strokeWidth={3}
                        dot={{ r: 5, fill: '#1e40af' }}
                        activeDot={{ r: 7 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </Box>
              ) : (
                <Box sx={{ py: 8, textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    No monthly trend data available for selected filter
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Low Attendance Students Table */}
        <Grid item xs={12}>
          <Card sx={{ borderRadius: 3, border: '1px solid var(--rbg-border)' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} sx={{ mb: 2 }}>
                <Box>
                  <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)">
                    Students With Low Attendance
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Configured Institute Threshold: <strong>{threshold}%</strong> minimum attendance
                  </Typography>
                </Box>
                <Chip
                  icon={<WarningAmberIcon fontSize="small" />}
                  label={`Threshold: < ${threshold}%`}
                  size="small"
                  color="warning"
                  variant="outlined"
                  sx={{ fontWeight: 600 }}
                />
              </Stack>

              {lowAttendanceStudents && lowAttendanceStudents.length > 0 ? (
                <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2 }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Student ID</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Student Name</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Course</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Batch</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Attendance %</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Status</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {lowAttendanceStudents.slice(0, 10).map((s) => (
                        <TableRow
                          key={s.studentId}
                          hover
                          sx={{ cursor: 'pointer' }}
                          onClick={() => navigate(`/students/${s.studentId}`)}
                        >
                          <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-accent)' }}>
                            {s.studentCode}
                          </TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{s.studentName}</TableCell>
                          <TableCell>{s.courseName}</TableCell>
                          <TableCell>{s.batchNumber ? `Batch #${s.batchNumber}` : '-'}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, color: s.belowThreshold ? '#dc2626' : '#16a34a' }}>
                            {formatPercentage(s.attendancePercentage)}
                          </TableCell>
                          <TableCell align="center">
                            {s.belowThreshold ? (
                              <Tooltip title={`Below configured threshold of ${threshold}%`}>
                                <Chip
                                  icon={<WarningAmberIcon style={{ fontSize: 14 }} />}
                                  label="At Risk"
                                  size="small"
                                  color="error"
                                  sx={{ fontWeight: 700, height: 22 }}
                                />
                              </Tooltip>
                            ) : (
                              <Chip
                                icon={<CheckCircleOutlineIcon style={{ fontSize: 14 }} />}
                                label="Satisfactory"
                                size="small"
                                color="success"
                                variant="outlined"
                                sx={{ fontWeight: 600, height: 22 }}
                              />
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              ) : (
                <Box sx={{ p: 4, textAlign: 'center', bgcolor: 'var(--rbg-bg-subtle)', borderRadius: 2 }}>
                  <CheckCircleOutlineIcon color="success" sx={{ fontSize: 36, mb: 1 }} />
                  <Typography variant="body2" fontWeight={600} color="var(--rbg-text-primary)">
                    No students currently below the {threshold}% attendance threshold.
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    All students with recorded attendance meet or exceed attendance criteria.
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};
