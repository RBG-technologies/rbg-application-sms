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
} from '@mui/material';
import QuizIcon from '@mui/icons-material/Quiz';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import { useNavigate } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { ExamAnalytics } from '../../types/dashboard';
import { formatPercentage } from '../../utils/formatters';

interface ExamSectionProps {
  data: ExamAnalytics | null;
  loading: boolean;
  error?: string | null;
}

export const ExamSection: React.FC<ExamSectionProps> = ({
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
          Loading examination analytics...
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

  const { summary, examPerformance, lowPerformanceStudents, passingThreshold } = data;

  return (
    <Box sx={{ mb: 4 }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
        <QuizIcon color="primary" />
        <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)">
          Exam Performance & Results
        </Typography>
      </Stack>

      <Grid container spacing={3}>
        {/* Exam KPIs & Overview */}
        <Grid item xs={12} md={4}>
          <Card sx={{ height: '100%', borderRadius: 3, border: '1px solid var(--rbg-border)' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="subtitle2" fontWeight={700} color="text.secondary" gutterBottom>
                EXAMINATION OVERVIEW
              </Typography>

              <Stack direction="row" alignItems="baseline" spacing={1} sx={{ mb: 2 }}>
                <Typography variant="h3" fontWeight={800} color="var(--rbg-text-primary)">
                  {summary ? formatPercentage(summary.averageScore) : '0%'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Average Score
                </Typography>
              </Stack>

              <Stack spacing={1.5} sx={{ mt: 2 }}>
                <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" color="text.secondary">Total Exams</Typography>
                    <Typography variant="subtitle2" fontWeight={700}>{summary?.totalExams || 0}</Typography>
                  </Stack>
                </Paper>

                <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" color="text.secondary">Completed / Evaluated</Typography>
                    <Typography variant="subtitle2" fontWeight={700} color="var(--rbg-text-accent)">{summary?.completedExams || 0}</Typography>
                  </Stack>
                </Paper>

                <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" color="text.secondary">Passed Students</Typography>
                    <Typography variant="subtitle2" fontWeight={700} color="#16a34a">
                      {summary?.passedStudents || 0}
                    </Typography>
                  </Stack>
                </Paper>

                <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" color="text.secondary">Failed Students</Typography>
                    <Typography variant="subtitle2" fontWeight={700} color="#dc2626">
                      {summary?.failedStudents || 0}
                    </Typography>
                  </Stack>
                </Paper>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Exam Performance Chart */}
        <Grid item xs={12} md={8}>
          <Card sx={{ height: '100%', borderRadius: 3, border: '1px solid var(--rbg-border)' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="subtitle2" fontWeight={700} color="text.secondary" gutterBottom>
                EXAM PERFORMANCE COMPARISON
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                Average score, pass percentage, and fail percentage per exam
              </Typography>

              {examPerformance && examPerformance.length > 0 ? (
                <Box sx={{ width: '100%', height: 280 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={examPerformance} margin={{ top: 10, right: 20, left: -10, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--rbg-border)" />
                      <XAxis dataKey="examName" tick={{ fontSize: 11, fill: '#64748b' }} angle={-15} textAnchor="end" />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(v) => `${v}%`} />
                      <RechartsTooltip formatter={(val: number) => [`${val}%`, '']} />
                      <Legend verticalAlign="top" height={36} />
                      <Bar dataKey="averagePercentage" name="Average %" fill="#1e40af" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="passPercentage" name="Pass %" fill="#16a34a" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="failPercentage" name="Fail %" fill="#dc2626" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              ) : (
                <Box sx={{ py: 8, textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    No completed exam performance records available for selected filter
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Low Exam Performance Students Table */}
        <Grid item xs={12}>
          <Card sx={{ borderRadius: 3, border: '1px solid var(--rbg-border)' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} sx={{ mb: 2 }}>
                <Box>
                  <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)">
                    Students With Low Exam Performance
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Configured Passing Threshold: <strong>{passingThreshold}%</strong>
                  </Typography>
                </Box>
                <Chip
                  icon={<CancelOutlinedIcon fontSize="small" />}
                  label={`Threshold: < ${passingThreshold}%`}
                  size="small"
                  color="error"
                  variant="outlined"
                  sx={{ fontWeight: 600 }}
                />
              </Stack>

              {lowPerformanceStudents && lowPerformanceStudents.length > 0 ? (
                <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2 }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Student ID</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Student Name</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Exam</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Score</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Percentage</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Result</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {lowPerformanceStudents.slice(0, 10).map((s, idx) => (
                        <TableRow
                          key={`${s.studentId}-${idx}`}
                          hover
                          sx={{ cursor: 'pointer' }}
                          onClick={() => navigate(`/students/${s.studentId}`)}
                        >
                          <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-accent)' }}>{s.studentCode}</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{s.studentName}</TableCell>
                          <TableCell>{s.examName}</TableCell>
                          <TableCell align="right">{s.score}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, color: '#dc2626' }}>
                            {formatPercentage(s.percentage)}
                          </TableCell>
                          <TableCell align="center">
                            <Chip
                              label={s.result}
                              size="small"
                              color={s.result === 'PASS' ? 'success' : 'error'}
                              sx={{ fontWeight: 700, height: 22 }}
                            />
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
                    No student attempts currently below the passing score.
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    All students in recorded exams have met or exceeded passing criteria.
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
