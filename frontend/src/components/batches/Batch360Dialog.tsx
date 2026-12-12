import React, { useEffect, useState } from 'react';
import {
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Stack,
  Grid,
  Chip,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import SchoolIcon from '@mui/icons-material/School';
import PersonIcon from '@mui/icons-material/Person';
import GroupsIcon from '@mui/icons-material/Groups';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import PaymentsIcon from '@mui/icons-material/Payments';
import AssessmentIcon from '@mui/icons-material/Assessment';
import { useNavigate } from 'react-router-dom';
import { batchApi } from '../../api/batchApi';
import { Batch360, Batch360Student } from '../../types/batch';

interface Batch360DialogProps {
  open: boolean;
  batchId: number | null;
  onClose: () => void;
}

export const Batch360Dialog: React.FC<Batch360DialogProps> = ({ open, batchId, onClose }) => {
  const navigate = useNavigate();
  const [data, setData] = useState<Batch360 | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && batchId) {
      fetchBatch360(batchId);
    } else {
      setData(null);
      setError(null);
    }
  }, [open, batchId]);

  const fetchBatch360 = async (id: number) => {
    try {
      setLoading(true);
      setError(null);
      const res = await batchApi.getBatch360(id);
      setData(res);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load Batch 360 overview');
    } finally {
      setLoading(false);
    }
  };

  const getCapacityColor = (occupancyRate: number | undefined) => {
    if (!occupancyRate) return 'success';
    if (occupancyRate >= 100) return 'error';
    if (occupancyRate >= 80) return 'warning';
    return 'success';
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ m: 0, p: 2.5, bgcolor: '#0f172a', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <GroupsIcon sx={{ color: '#38bdf8' }} />
          <Box>
            <Typography variant="h6" fontWeight={700} sx={{ color: '#fff' }}>
              Batch 360° Operational Console
            </Typography>
            {data && (
              <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                Batch #{data.batchNumber} — {data.batchName} ({data.courseName})
              </Typography>
            )}
          </Box>
        </Stack>
        <IconButton onClick={onClose} sx={{ color: '#94a3b8', '&:hover': { color: '#fff' } }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3, bgcolor: 'var(--rbg-bg-subtle)' }}>
        {loading ? (
          <Box sx={{ py: 8, textAlign: 'center' }}>
            <CircularProgress size={44} />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              Computing batch performance, trainer assignments, and roster metrics...
            </Typography>
          </Box>
        ) : error ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        ) : data ? (
          <Stack spacing={3}>
            {/* Batch Header Overview */}
            <Paper sx={{ p: 2.5, borderRadius: 2, border: '1px solid var(--rbg-border)' }}>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>
                    BATCH IDENTIFIER
                  </Typography>
                  <Typography variant="h5" fontWeight={800} color="var(--rbg-text-accent)">
                    Batch #{data.batchNumber}
                  </Typography>
                  <Typography variant="body2" fontWeight={600} color="var(--rbg-text-secondary)">
                    {data.batchName}
                  </Typography>
                </Grid>

                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>
                    COURSE
                  </Typography>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
                    <Chip
                      icon={<SchoolIcon fontSize="small" />}
                      label={data.courseName}
                      size="small"
                      color="primary"
                      variant="outlined"
                      sx={{ fontWeight: 600 }}
                    />
                  </Stack>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                    Fee: ₹{(data.courseFee || 0).toLocaleString('en-IN')}
                  </Typography>
                </Grid>

                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>
                    SCHEDULE & STATUS
                  </Typography>
                  <Typography variant="body2" fontWeight={600} color="var(--rbg-text-secondary)">
                    {data.timing}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {data.startDate} to {data.endDate || 'Ongoing'}
                  </Typography>
                  <Box sx={{ mt: 0.5 }}>
                    <Chip
                      label={data.status}
                      size="small"
                      color={data.status === 'ACTIVE' ? 'success' : data.status === 'COMPLETED' ? 'info' : 'default'}
                      sx={{ fontWeight: 700 }}
                    />
                  </Box>
                </Grid>
              </Grid>
            </Paper>

            {/* Capacity & Seat Occupancy */}
            <Paper sx={{ p: 2.5, borderRadius: 2, border: '1px solid var(--rbg-border)', bgcolor: 'var(--rbg-bg-surface)' }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                <Typography variant="subtitle2" fontWeight={700} color="var(--rbg-text-heading)" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <TrendingUpIcon color="primary" fontSize="small" />
                  Batch Capacity & Seat Occupancy
                </Typography>
                <Typography variant="body2" fontWeight={700} color="var(--rbg-text-accent)">
                  {data.enrolledStudents} / {data.maxCapacity} Enrolled ({data.occupancyPercentage.toFixed(1)}%)
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={Math.min(data.occupancyPercentage, 100)}
                color={getCapacityColor(data.occupancyPercentage)}
                sx={{ height: 10, borderRadius: 5, mb: 1 }}
              />
              <Grid container spacing={2} sx={{ mt: 0.5 }}>
                <Grid item xs={4}>
                  <Typography variant="caption" color="text.secondary">MAX CAPACITY</Typography>
                  <Typography variant="body1" fontWeight={700}>{data.maxCapacity} Seats</Typography>
                </Grid>
                <Grid item xs={4}>
                  <Typography variant="caption" color="text.secondary">CURRENT STUDENTS</Typography>
                  <Typography variant="body1" fontWeight={700} color="#16a34a">{data.enrolledStudents}</Typography>
                </Grid>
                <Grid item xs={4}>
                  <Typography variant="caption" color="text.secondary">AVAILABLE SEATS</Typography>
                  <Typography variant="body1" fontWeight={700} color={data.availableSeats <= 3 ? '#dc2626' : '#2563eb'}>
                    {data.availableSeats} Seats
                  </Typography>
                </Grid>
              </Grid>
            </Paper>

            {/* Operational Metrics Cards */}
            <Grid container spacing={2}>
              {/* Trainer */}
              <Grid item xs={12} sm={6} md={3}>
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: '100%', bgcolor: 'var(--rbg-bg-surface)' }}>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                    <PersonIcon color="primary" fontSize="small" />
                    <Typography variant="caption" fontWeight={700} color="text.secondary">
                      TRAINER
                    </Typography>
                  </Stack>
                  <Typography variant="subtitle2" fontWeight={700} color="var(--rbg-text-primary)">
                    {data.trainerName || data.trainerUserName || 'Unassigned'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', wordBreak: 'break-all' }}>
                    Primary Assigned Staff
                  </Typography>
                </Paper>
              </Grid>

              {/* Attendance */}
              <Grid item xs={12} sm={6} md={3}>
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: '100%', bgcolor: 'var(--rbg-bg-surface)' }}>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                    <EventAvailableIcon color="info" fontSize="small" />
                    <Typography variant="caption" fontWeight={700} color="text.secondary">
                      AVG ATTENDANCE
                    </Typography>
                  </Stack>
                  <Typography variant="h6" fontWeight={800} color={data.attendanceRate >= 75 ? '#16a34a' : '#dc2626'}>
                    {data.attendanceRate.toFixed(1)}%
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Threshold: &gt;= 75%
                  </Typography>
                </Paper>
              </Grid>

              {/* Exam Average */}
              <Grid item xs={12} sm={6} md={3}>
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: '100%', bgcolor: 'var(--rbg-bg-surface)' }}>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                    <AssessmentIcon color="secondary" fontSize="small" />
                    <Typography variant="caption" fontWeight={700} color="text.secondary">
                      EXAM AVERAGE
                    </Typography>
                  </Stack>
                  <Typography variant="h6" fontWeight={800} color={data.examAverage >= 65 ? '#16a34a' : '#ea580c'}>
                    {data.examAverage.toFixed(1)}%
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Benchmark: &gt;= 65%
                  </Typography>
                </Paper>
              </Grid>

              {/* Total Fee Collection */}
              <Grid item xs={12} sm={6} md={3}>
                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: '100%', bgcolor: 'var(--rbg-bg-surface)' }}>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                    <PaymentsIcon color="success" fontSize="small" />
                    <Typography variant="caption" fontWeight={700} color="text.secondary">
                      FEES COLLECTED
                    </Typography>
                  </Stack>
                  <Typography variant="h6" fontWeight={800} color="#16a34a">
                    ₹{(data.totalFeesCollected || 0).toLocaleString('en-IN')}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Pending: ₹{(data.totalFeesPending || 0).toLocaleString('en-IN')}
                  </Typography>
                </Paper>
              </Grid>
            </Grid>

            {/* Enrolled Students Roster */}
            <Paper sx={{ p: 2.5, borderRadius: 2, border: '1px solid var(--rbg-border)', bgcolor: 'var(--rbg-bg-surface)' }}>
              <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)" sx={{ mb: 2 }}>
                Enrolled Student Roster ({data.students ? data.students.length : 0})
              </Typography>
              {(!data.students || data.students.length === 0) ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                  No students are currently enrolled in this batch.
                </Typography>
              ) : (
                <TableContainer sx={{ maxHeight: 300 }}>
                  <Table size="small" stickyHeader>
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700 }}>Student ID</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Full Name</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Phone / Email</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Attendance %</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="right">Action</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {data.students.map((st: Batch360Student) => (
                        <TableRow key={st.id} hover>
                          <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-accent)' }}>
                            {st.studentCode}
                          </TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>
                            {st.fullName}
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption" display="block">{st.phone}</Typography>
                            <Typography variant="caption" color="text.secondary">{st.email}</Typography>
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={st.status}
                              size="small"
                              color={st.status === 'ACTIVE' ? 'success' : st.status === 'COMPLETED' ? 'primary' : 'default'}
                              sx={{ fontWeight: 600, fontSize: '0.7rem', height: 20 }}
                            />
                          </TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>
                            {st.attendancePercentage != null ? `${st.attendancePercentage.toFixed(1)}%` : '—'}
                          </TableCell>
                          <TableCell align="right">
                            <Tooltip title="Open Student 360">
                              <IconButton
                                size="small"
                                color="primary"
                                onClick={() => {
                                  onClose();
                                  navigate(`/students/${st.id}`);
                                }}
                              >
                                <OpenInNewIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Paper>
          </Stack>
        ) : null}
      </DialogContent>

      <DialogActions sx={{ p: 2, bgcolor: 'var(--rbg-bg-subtle)' }}>
        <Button onClick={onClose} variant="contained" sx={{ bgcolor: '#0f172a' }}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default Batch360Dialog;
