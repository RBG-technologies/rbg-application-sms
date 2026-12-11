import React, { useEffect, useState, useCallback } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  Alert,
  CircularProgress,
  Tooltip,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import EventNoteIcon from '@mui/icons-material/EventNote';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import RefreshIcon from '@mui/icons-material/Refresh';
import TodayIcon from '@mui/icons-material/Today';
import WarningIcon from '@mui/icons-material/Warning';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import { useNavigate } from 'react-router-dom';
import { followUpApi } from '../../api/followUpApi';
import { StudentFollowUp, FollowUpStatus, FollowUpPurpose } from '../../types/followup';
import { useAuth } from '../../context/AuthContext';

export const FollowUpsPage: React.FC = () => {
  const navigate = useNavigate();
  const { hasPermission } = useAuth();

  const [followUps, setFollowUps] = useState<StudentFollowUp[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [purposeFilter, setPurposeFilter] = useState<string>('ALL');
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Complete Dialog
  const [completeDialogOpen, setCompleteDialogOpen] = useState(false);
  const [selectedFollowUp, setSelectedFollowUp] = useState<StudentFollowUp | null>(null);
  const [outcomeNotes, setOutcomeNotes] = useState('');
  const [completing, setCompleting] = useState(false);

  const fetchFollowUps = useCallback(async () => {
    try {
      setLoading(true);
      const res = await followUpApi.getFollowUps({ size: 200 });
      setFollowUps(res?.data?.content || []);
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: err.response?.data?.message || 'Failed to load follow-ups' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFollowUps();
  }, [fetchFollowUps]);

  const handleOpenCompleteDialog = (item: StudentFollowUp) => {
    setSelectedFollowUp(item);
    setOutcomeNotes('');
    setCompleteDialogOpen(true);
  };

  const handleConfirmComplete = async () => {
    if (!selectedFollowUp) return;
    try {
      setCompleting(true);
      await followUpApi.updateFollowUpStatus(selectedFollowUp.id, {
        status: 'COMPLETED',
        resolutionNotes: outcomeNotes.trim() || undefined,
      });
      setAlertMsg({ type: 'success', message: 'Follow-up marked as COMPLETED' });
      setCompleteDialogOpen(false);
      fetchFollowUps();
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: err.response?.data?.message || 'Failed to complete follow-up' });
    } finally {
      setCompleting(false);
    }
  };

  const handleCancelFollowUp = async (id: number) => {
    try {
      await followUpApi.updateFollowUpStatus(id, { status: 'CANCELLED' });
      setAlertMsg({ type: 'success', message: 'Follow-up marked as CANCELLED' });
      fetchFollowUps();
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: err.response?.data?.message || 'Failed to cancel follow-up' });
    }
  };

  const todayStr = new Date().toISOString().slice(0, 10);

  // Metrics computation
  const totalCount = followUps.length;
  const dueTodayCount = followUps.filter(f => f.status === 'PENDING' && f.dueDate === todayStr).length;
  const overdueCount = followUps.filter(f => f.status === 'PENDING' && f.dueDate < todayStr).length;
  const completedCount = followUps.filter(f => f.status === 'COMPLETED').length;

  // Filter items
  const filteredItems = followUps.filter(item => {
    if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
    if (purposeFilter !== 'ALL' && item.purpose !== purposeFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchName = item.studentName?.toLowerCase().includes(q);
      const matchCode = item.studentCode?.toLowerCase().includes(q);
      const matchStaff = item.assignedToName?.toLowerCase().includes(q);
      const matchNotes = item.notes?.toLowerCase().includes(q);
      if (!matchName && !matchCode && !matchStaff && !matchNotes) return false;
    }
    return true;
  });

  const getStatusColor = (status: FollowUpStatus) => {
    switch (status) {
      case 'PENDING':
        return 'warning';
      case 'COMPLETED':
        return 'success';
      case 'CANCELLED':
        return 'default';
      default:
        return 'default';
    }
  };

  const getPurposeLabel = (purpose: FollowUpPurpose) => {
    switch (purpose) {
      case 'COURSE_INQUIRY': return 'Course Inquiry';
      case 'FEE_FOLLOWUP': return 'Fee Follow-up';
      case 'ATTENDANCE_FOLLOWUP': return 'Attendance Follow-up';
      case 'PLACEMENT_FOLLOWUP': return 'Placement Follow-up';
      case 'JOB_GUARANTEE_FOLLOWUP': return 'Job Guarantee Follow-up';
      case 'GENERAL_COUNSELLING': return 'General Counselling';
      default: return purpose;
    }
  };

  return (
    <Box sx={{ p: { xs: 0, md: 1 } }}>
      {/* Header */}
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2} sx={{ mb: 3 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)">
            Student Follow-ups & Counselling
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Operational staff dashboard for tracking student inquiries, fee alerts, attendance interventions, and counselling sessions.
          </Typography>
        </Box>
        <Tooltip title="Refresh follow-ups">
          <IconButton onClick={fetchFollowUps} disabled={loading} color="primary">
            <RefreshIcon />
          </IconButton>
        </Tooltip>
      </Stack>

      {alertMsg && (
        <Alert severity={alertMsg.type} sx={{ mb: 3 }} onClose={() => setAlertMsg(null)}>
          {alertMsg.message}
        </Alert>
      )}

      {/* KPI Summary Cards */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3, border: '1px solid var(--rbg-border)', bgcolor: 'var(--rbg-bg-surface)' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>
                    TOTAL FOLLOW-UPS
                  </Typography>
                  <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)">
                    {totalCount}
                  </Typography>
                </Box>
                <EventNoteIcon sx={{ fontSize: 36, color: '#3b82f6' }} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3, border: '1px solid #fde68a', bgcolor: 'var(--rbg-bg-soft-amber)' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="caption" color="#b45309" fontWeight={700}>
                    DUE TODAY
                  </Typography>
                  <Typography variant="h4" fontWeight={800} color="#d97706">
                    {dueTodayCount}
                  </Typography>
                </Box>
                <TodayIcon sx={{ fontSize: 36, color: '#f59e0b' }} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3, border: '1px solid #fecaca', bgcolor: 'var(--rbg-bg-soft-red)' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="caption" color="#b91c1c" fontWeight={700}>
                    OVERDUE PENDING
                  </Typography>
                  <Typography variant="h4" fontWeight={800} color="#dc2626">
                    {overdueCount}
                  </Typography>
                </Box>
                <WarningIcon sx={{ fontSize: 36, color: '#ef4444' }} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: 3, border: '1px solid #bbf7d0', bgcolor: 'var(--rbg-bg-soft-green)' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="caption" color="#15803d" fontWeight={700}>
                    COMPLETED
                  </Typography>
                  <Typography variant="h4" fontWeight={800} color="#16a34a">
                    {completedCount}
                  </Typography>
                </Box>
                <DoneAllIcon sx={{ fontSize: 36, color: '#22c55e' }} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters */}
      <Paper sx={{ p: 2.5, mb: 3, borderRadius: 2, border: '1px solid var(--rbg-border)' }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={5}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search by student name, ID, staff, or notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
          <Grid item xs={12} sm={3.5}>
            <TextField
              select
              fullWidth
              size="small"
              label="Filter by Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <MenuItem value="ALL">All Statuses</MenuItem>
              <MenuItem value="PENDING">PENDING</MenuItem>
              <MenuItem value="COMPLETED">COMPLETED</MenuItem>
              <MenuItem value="CANCELLED">CANCELLED</MenuItem>
            </TextField>
          </Grid>
          <Grid item xs={12} sm={3.5}>
            <TextField
              select
              fullWidth
              size="small"
              label="Filter by Purpose"
              value={purposeFilter}
              onChange={(e) => setPurposeFilter(e.target.value)}
            >
              <MenuItem value="ALL">All Purposes</MenuItem>
              <MenuItem value="COURSE_INQUIRY">Course Inquiry</MenuItem>
              <MenuItem value="FEE_FOLLOWUP">Fee Follow-up</MenuItem>
              <MenuItem value="ATTENDANCE_FOLLOWUP">Attendance Follow-up</MenuItem>
              <MenuItem value="PLACEMENT_FOLLOWUP">Placement Follow-up</MenuItem>
              <MenuItem value="JOB_GUARANTEE_FOLLOWUP">Job Guarantee</MenuItem>
              <MenuItem value="GENERAL_COUNSELLING">General Counselling</MenuItem>
            </TextField>
          </Grid>
        </Grid>
      </Paper>

      {/* Table */}
      <Paper sx={{ borderRadius: 2, border: '1px solid var(--rbg-border)', overflow: 'hidden' }}>
        <TableContainer>
          <Table>
            <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Student</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Scheduled Date</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Purpose</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Assigned Staff</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Notes</TableCell>
                <TableCell sx={{ fontWeight: 700 }} align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={36} />
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      Loading follow-ups...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : filteredItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <EventNoteIcon sx={{ fontSize: 44, color: '#94a3b8', mb: 1 }} />
                    <Typography variant="subtitle1" fontWeight={600} color="text.secondary">
                      No follow-up items found
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Schedule follow-ups directly from any student's 360° profile.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredItems.map((item) => {
                  const isOverdue = item.status === 'PENDING' && item.dueDate < todayStr;
                  const isToday = item.status === 'PENDING' && item.dueDate === todayStr;

                  return (
                    <TableRow key={item.id} hover sx={{ bgcolor: isOverdue ? '#fff5f5' : isToday ? '#fffbeb' : undefined }}>
                      <TableCell>
                        <Typography variant="subtitle2" fontWeight={700} color="var(--rbg-text-primary)">
                          {item.studentName || `Student #${item.studentId}`}
                        </Typography>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Chip
                            label={item.studentCode || `ID: ${item.studentId}`}
                            size="small"
                            sx={{ fontWeight: 700, fontSize: '0.7rem', height: 20 }}
                          />
                          <Tooltip title="View Student 360">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => navigate(`/students/${item.studentId}`)}
                            >
                              <OpenInNewIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {item.dueDate}
                        </Typography>
                        {isOverdue && (
                          <Chip label="OVERDUE" size="small" color="error" sx={{ height: 18, fontSize: '0.65rem', fontWeight: 800 }} />
                        )}
                        {isToday && (
                          <Chip label="TODAY" size="small" color="warning" sx={{ height: 18, fontSize: '0.65rem', fontWeight: 800 }} />
                        )}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={getPurposeLabel(item.purpose)}
                          size="small"
                          variant="outlined"
                          sx={{ fontWeight: 600 }}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={item.status}
                          size="small"
                          color={getStatusColor(item.status)}
                          sx={{ fontWeight: 700 }}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {item.assignedToName || 'Unassigned'}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ maxWidth: 280 }}>
                        <Typography variant="body2" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.notes}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        {item.status === 'PENDING' && hasPermission('FOLLOW_UP_MANAGE') && (
                          <Stack direction="row" spacing={1} justifyContent="flex-end">
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              startIcon={<CheckCircleIcon />}
                              onClick={() => handleOpenCompleteDialog(item)}
                              sx={{ textTransform: 'none', py: 0.5 }}
                            >
                              Complete
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              color="error"
                              startIcon={<CancelIcon />}
                              onClick={() => handleCancelFollowUp(item.id)}
                              sx={{ textTransform: 'none', py: 0.5 }}
                            >
                              Cancel
                            </Button>
                          </Stack>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Complete Follow-up Dialog */}
      <Dialog open={completeDialogOpen} onClose={() => setCompleteDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Complete Follow-up</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {selectedFollowUp && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Typography variant="body2" color="text.secondary">
                Completing follow-up for <strong>{selectedFollowUp.studentName}</strong> ({selectedFollowUp.studentCode})
              </Typography>
              <TextField
                multiline
                rows={3}
                fullWidth
                label="Outcome / Resolution Notes"
                placeholder="Record counselling notes, student agreement, payment confirmation date, etc."
                value={outcomeNotes}
                onChange={(e) => setOutcomeNotes(e.target.value)}
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setCompleteDialogOpen(false)}>Dismiss</Button>
          <Button
            variant="contained"
            color="success"
            disabled={completing}
            onClick={handleConfirmComplete}
          >
            {completing ? <CircularProgress size={24} color="inherit" /> : 'Confirm Completed'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default FollowUpsPage;
