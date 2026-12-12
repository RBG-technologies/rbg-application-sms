import React, { useEffect, useState, useCallback } from 'react';
import {
  Box,
  Button,
  Card,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Drawer,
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
  TablePagination,
  TableRow,
  TextField,
  Typography,
  Alert,
  CircularProgress,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CloseIcon from '@mui/icons-material/Close';
import ClassIcon from '@mui/icons-material/Class';
import SchoolIcon from '@mui/icons-material/School';
import PublishedWithChangesIcon from '@mui/icons-material/PublishedWithChanges';
import GroupsIcon from '@mui/icons-material/Groups';
import { batchApi } from '../../api/batchApi';
import { courseApi } from '../../api/courseApi';
import { Batch, BatchStatus, CreateBatchPayload, UpdateBatchPayload } from '../../types/batch';
import { Course } from '../../types/course';
import { useAuth } from '../../context/AuthContext';
import { Batch360Dialog } from '../../components/batches/Batch360Dialog';

export const BatchListPage: React.FC = () => {
  const { hasPermission } = useAuth();

  const [batches, setBatches] = useState<Batch[]>([]);
  const [activeCourses, setActiveCourses] = useState<Course[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [selectedCourseFilter, setSelectedCourseFilter] = useState<string>('ALL');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(false);
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Add / Edit Modal State
  const [formOpen, setFormOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);
  const [formData, setFormData] = useState({
    batchNumber: '',
    batchName: '',
    courseId: '',
    startDate: '',
    endDate: '',
    timing: '',
    trainerName: '',
    status: 'PLANNED' as BatchStatus,
    maxCapacity: '30',
  });
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});

  // Batch 360 Dialog State
  const [batch360Id, setBatch360Id] = useState<number | null>(null);

  // Status Change Dialog State
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [batchToChangeStatus, setBatchToChangeStatus] = useState<Batch | null>(null);
  const [newStatus, setNewStatus] = useState<BatchStatus>('ACTIVE');

  // Details Drawer State
  const [detailsDrawerOpen, setDetailsDrawerOpen] = useState(false);
  const [detailBatch, setDetailBatch] = useState<Batch | null>(null);

  // Load Active Courses for Dropdowns
  const loadCourses = async () => {
    try {
      const courses = await courseApi.getActiveCourses();
      setActiveCourses(courses);
    } catch {
      // Handled silently
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const fetchBatches = useCallback(async () => {
    try {
      setLoading(true);
      const courseIdParam = selectedCourseFilter !== 'ALL' ? parseInt(selectedCourseFilter, 10) : undefined;
      const statusParam = selectedStatusFilter !== 'ALL' ? (selectedStatusFilter as BatchStatus) : undefined;

      const res = await batchApi.getBatches({
        courseId: courseIdParam,
        status: statusParam,
        search: search.trim() || undefined,
        page,
        size: pageSize,
        sortBy: 'batchNumber',
        sortDir: 'desc',
      });
      if (res.success) {
        setBatches(res.data.content);
        setTotalElements(res.data.totalElements);
      }
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: err.response?.data?.message || 'Failed to load batches' });
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, selectedCourseFilter, selectedStatusFilter]);

  useEffect(() => {
    fetchBatches();
  }, [fetchBatches]);

  const handleOpenCreateModal = () => {
    setIsEditMode(false);
    setSelectedBatch(null);
    setFormData({
      batchNumber: '',
      batchName: '',
      courseId: activeCourses.length > 0 ? activeCourses[0].id.toString() : '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
      timing: '',
      trainerName: '',
      status: 'PLANNED',
      maxCapacity: '30',
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const handleOpenEditModal = (batch: Batch) => {
    setIsEditMode(true);
    setSelectedBatch(batch);
    setFormData({
      batchNumber: batch.batchNumber.toString(),
      batchName: batch.batchName,
      courseId: batch.courseId.toString(),
      startDate: batch.startDate,
      endDate: batch.endDate || '',
      timing: batch.timing,
      trainerName: batch.trainerName || '',
      status: batch.status,
      maxCapacity: (batch.maxCapacity || 30).toString(),
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const validateForm = () => {
    const errors: { [key: string]: string } = {};
    const bNum = parseInt(formData.batchNumber, 10);
    if (!formData.batchNumber.trim() || isNaN(bNum) || bNum <= 0) {
      errors.batchNumber = 'Batch number must be a strictly positive integer (e.g. 76)';
    }
    if (!formData.batchName.trim()) {
      errors.batchName = 'Batch name is required';
    }
    if (!formData.courseId) {
      errors.courseId = 'Please select an active course';
    }
    if (!formData.startDate) {
      errors.startDate = 'Start date is required';
    }
    if (formData.startDate && formData.endDate && formData.endDate < formData.startDate) {
      errors.endDate = 'End date cannot precede start date';
    }
    if (!formData.timing.trim()) {
      errors.timing = 'Timing is required (e.g. 10:00 AM - 12:00 PM)';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveBatch = async () => {
    if (!validateForm()) return;

    try {
      const parsedCapacity = formData.maxCapacity ? parseInt(formData.maxCapacity, 10) : 30;
      if (isEditMode && selectedBatch) {
        const payload: UpdateBatchPayload = {
          batchNumber: parseInt(formData.batchNumber, 10),
          batchName: formData.batchName.trim(),
          courseId: parseInt(formData.courseId, 10),
          startDate: formData.startDate,
          endDate: formData.endDate || undefined,
          timing: formData.timing.trim(),
          trainerName: formData.trainerName.trim() || undefined,
          status: formData.status,
          maxCapacity: parsedCapacity,
        };
        await batchApi.updateBatch(selectedBatch.id, payload);
        setAlertMsg({ type: 'success', message: 'Batch updated successfully' });
      } else {
        const payload: CreateBatchPayload = {
          batchNumber: parseInt(formData.batchNumber, 10),
          batchName: formData.batchName.trim(),
          courseId: parseInt(formData.courseId, 10),
          startDate: formData.startDate,
          endDate: formData.endDate || undefined,
          timing: formData.timing.trim(),
          trainerName: formData.trainerName.trim() || undefined,
          status: formData.status,
          maxCapacity: parsedCapacity,
        };
        await batchApi.createBatch(payload);
        setAlertMsg({ type: 'success', message: 'Batch created successfully' });
      }
      setFormOpen(false);
      fetchBatches();
    } catch (err: any) {
      setAlertMsg({
        type: 'error',
        message: err.response?.data?.message || 'Failed to save batch. Ensure batch number is unique.',
      });
    }
  };

  const handleOpenStatusDialog = (batch: Batch) => {
    setBatchToChangeStatus(batch);
    setNewStatus(batch.status);
    setStatusDialogOpen(true);
  };

  const handleConfirmStatusChange = async () => {
    if (!batchToChangeStatus) return;
    try {
      await batchApi.updateBatchStatus(batchToChangeStatus.id, newStatus);
      setAlertMsg({
        type: 'success',
        message: `Batch #${batchToChangeStatus.batchNumber} status changed to ${newStatus}`,
      });
      setStatusDialogOpen(false);
      fetchBatches();
    } catch (err: any) {
      setAlertMsg({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update batch status',
      });
    }
  };

  const handleViewDetails = (batch: Batch) => {
    setDetailBatch(batch);
    setDetailsDrawerOpen(true);
  };

  const getStatusChipColor = (status: BatchStatus) => {
    switch (status) {
      case 'ACTIVE':
        return 'success';
      case 'PLANNED':
        return 'info';
      case 'COMPLETED':
        return 'primary';
      case 'CANCELLED':
        return 'error';
      default:
        return 'default';
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} mb={3} gap={2}>
        <Box>
          <Typography variant="h5" fontWeight={700} color="var(--rbg-text-primary)">
            Batch Management
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Organize student training batches, schedules, timings, trainers, and lifecycle statuses.
          </Typography>
        </Box>
        {hasPermission('BATCH_CREATE') && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleOpenCreateModal}
            sx={{ textTransform: 'none', px: 2.5, bgcolor: '#1e40af', fontWeight: 600 }}
          >
            Add Batch
          </Button>
        )}
      </Stack>

      {/* Notifications */}
      {alertMsg && (
        <Alert severity={alertMsg.type} sx={{ mb: 3 }} onClose={() => setAlertMsg(null)}>
          {alertMsg.message}
        </Alert>
      )}

      {/* Filter Toolbar */}
      <Card sx={{ p: 2, mb: 3, borderRadius: 2, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems="center">
          <TextField
            placeholder="Search by batch name, trainer, or course..."
            size="small"
            fullWidth
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" />
                </InputAdornment>
              ),
            }}
          />
          <TextField
            select
            label="Course Filter"
            size="small"
            value={selectedCourseFilter}
            onChange={(e) => {
              setSelectedCourseFilter(e.target.value);
              setPage(0);
            }}
            sx={{ minWidth: 200 }}
          >
            <MenuItem value="ALL">All Courses</MenuItem>
            {activeCourses.map((c) => (
              <MenuItem key={c.id} value={c.id.toString()}>
                {c.courseName}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Status Filter"
            size="small"
            value={selectedStatusFilter}
            onChange={(e) => {
              setSelectedStatusFilter(e.target.value);
              setPage(0);
            }}
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="ALL">All Statuses</MenuItem>
            <MenuItem value="PLANNED">Planned</MenuItem>
            <MenuItem value="ACTIVE">Active</MenuItem>
            <MenuItem value="COMPLETED">Completed</MenuItem>
            <MenuItem value="CANCELLED">Cancelled</MenuItem>
          </TextField>
        </Stack>
      </Card>

      {/* Batch Data Table */}
      <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
        <Table>
          <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Batch No</TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Batch Name</TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Course</TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Timing</TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Trainer</TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Start Date</TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }} align="right">
                Actions
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                  <CircularProgress size={36} />
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Loading batches...
                  </Typography>
                </TableCell>
              </TableRow>
            ) : batches.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                  <ClassIcon sx={{ fontSize: 48, color: '#94a3b8', mb: 1 }} />
                  <Typography variant="subtitle1" fontWeight={600} color="text.secondary">
                    No batches found
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Try adjusting filters or schedule a new training batch.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              batches.map((batch) => (
                <TableRow key={batch.id} hover>
                  <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-accent)' }}>
                    #{batch.batchNumber}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: 'var(--rbg-text-heading)' }}>
                    {batch.batchName}
                  </TableCell>
                  <TableCell>
                    <Chip
                      icon={<SchoolIcon fontSize="small" />}
                      label={batch.courseName}
                      size="small"
                      variant="outlined"
                      sx={{ fontWeight: 500 }}
                    />
                  </TableCell>
                  <TableCell>{batch.timing}</TableCell>
                  <TableCell>{batch.trainerName || <Typography variant="caption" color="text.secondary">Unassigned</Typography>}</TableCell>
                  <TableCell>{batch.startDate}</TableCell>
                  <TableCell>
                    <Chip
                      label={batch.status}
                      size="small"
                      color={getStatusChipColor(batch.status)}
                      sx={{ fontWeight: 700, fontSize: '0.75rem' }}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} justifyContent="flex-end">
                      <IconButton
                        size="small"
                        color="primary"
                        data-testid="batch-360-btn"
                        onClick={() => setBatch360Id(batch.id)}
                        title="Open Batch 360° Console"
                      >
                        <GroupsIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => handleViewDetails(batch)}
                        title="View Batch Details"
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                      {hasPermission('BATCH_UPDATE') && (
                        <>
                          <IconButton
                            size="small"
                            color="info"
                            onClick={() => handleOpenStatusDialog(batch)}
                            title="Change Batch Status"
                          >
                            <PublishedWithChangesIcon fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            color="secondary"
                            onClick={() => handleOpenEditModal(batch)}
                            title="Edit Batch"
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <TablePagination
          component="div"
          count={totalElements}
          page={page}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPage={pageSize}
          onRowsPerPageChange={(e) => {
            setPageSize(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 20, 50]}
        />
      </TableContainer>

      {/* Add / Edit Batch Dialog */}
      <Dialog open={formOpen} onClose={() => setFormOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>
          {isEditMode ? `Edit Batch #${selectedBatch?.batchNumber}` : 'Schedule New Batch'}
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ pt: 2.5 }}>
          <Stack spacing={2.5}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Batch Number"
                required
                type="number"
                fullWidth
                value={formData.batchNumber}
                onChange={(e) => setFormData({ ...formData, batchNumber: e.target.value })}
                error={Boolean(formErrors.batchNumber)}
                helperText={formErrors.batchNumber || 'Numeric ID (e.g. 76 for RBG760001)'}
                placeholder="76"
              />
              <TextField
                select
                label="Academic Course"
                required
                fullWidth
                value={formData.courseId}
                onChange={(e) => setFormData({ ...formData, courseId: e.target.value })}
                error={Boolean(formErrors.courseId)}
                helperText={formErrors.courseId}
              >
                {activeCourses.map((c) => (
                  <MenuItem key={c.id} value={c.id.toString()}>
                    {c.courseName} (₹{c.fee})
                  </MenuItem>
                ))}
              </TextField>
            </Stack>

            <TextField
              label="Batch Name"
              required
              fullWidth
              value={formData.batchName}
              onChange={(e) => setFormData({ ...formData, batchName: e.target.value })}
              error={Boolean(formErrors.batchName)}
              helperText={formErrors.batchName}
              placeholder="e.g. Java Full Stack - Morning 76"
            />

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Start Date"
                type="date"
                required
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                error={Boolean(formErrors.startDate)}
                helperText={formErrors.startDate}
              />
              <TextField
                label="Expected End Date"
                type="date"
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                error={Boolean(formErrors.endDate)}
                helperText={formErrors.endDate}
              />
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Daily Timing"
                required
                fullWidth
                value={formData.timing}
                onChange={(e) => setFormData({ ...formData, timing: e.target.value })}
                error={Boolean(formErrors.timing)}
                helperText={formErrors.timing || 'e.g. 10:00 AM - 12:00 PM'}
                placeholder="10:00 AM - 12:00 PM"
              />
              <TextField
                label="Assigned Trainer"
                fullWidth
                value={formData.trainerName}
                onChange={(e) => setFormData({ ...formData, trainerName: e.target.value })}
                placeholder="Trainer name"
              />
              <TextField
                label="Max Capacity"
                type="number"
                fullWidth
                value={formData.maxCapacity}
                onChange={(e) => setFormData({ ...formData, maxCapacity: e.target.value })}
                helperText="Maximum seats (e.g. 30)"
                placeholder="30"
              />
            </Stack>

            <TextField
              select
              label="Batch Initial Status"
              fullWidth
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as BatchStatus })}
            >
              <MenuItem value="PLANNED">PLANNED (Upcoming)</MenuItem>
              <MenuItem value="ACTIVE">ACTIVE (In Progress)</MenuItem>
              <MenuItem value="COMPLETED">COMPLETED</MenuItem>
              <MenuItem value="CANCELLED">CANCELLED</MenuItem>
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setFormOpen(false)} color="inherit" sx={{ textTransform: 'none' }}>
            Cancel
          </Button>
          <Button
            onClick={handleSaveBatch}
            variant="contained"
            sx={{ bgcolor: '#1e40af', textTransform: 'none', px: 3 }}
          >
            {isEditMode ? 'Update Batch' : 'Create Batch'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Change Status Dialog */}
      <Dialog open={statusDialogOpen} onClose={() => setStatusDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          Change Batch Status
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Update the lifecycle state for <strong>Batch #{batchToChangeStatus?.batchNumber}</strong>:
          </Typography>
          <TextField
            select
            fullWidth
            label="Lifecycle Status"
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as BatchStatus)}
          >
            <MenuItem value="PLANNED">PLANNED</MenuItem>
            <MenuItem value="ACTIVE">ACTIVE</MenuItem>
            <MenuItem value="COMPLETED">COMPLETED</MenuItem>
            <MenuItem value="CANCELLED">CANCELLED</MenuItem>
          </TextField>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setStatusDialogOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button onClick={handleConfirmStatusChange} variant="contained" color="primary">
            Apply Status
          </Button>
        </DialogActions>
      </Dialog>

      {/* Batch Details Drawer */}
      <Drawer
        anchor="right"
        open={detailsDrawerOpen}
        onClose={() => setDetailsDrawerOpen(false)}
        PaperProps={{ sx: { width: { xs: '100%', sm: 460 }, p: 3 } }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6" fontWeight={700}>
            Batch Details
          </Typography>
          <IconButton onClick={() => setDetailsDrawerOpen(false)} size="small">
            <CloseIcon />
          </IconButton>
        </Stack>
        <Divider sx={{ mb: 2 }} />

        {detailBatch && (
          <Stack spacing={2.5}>
            <Box>
              <Typography variant="caption" color="text.secondary">
                BATCH IDENTIFIER
              </Typography>
              <Typography variant="h5" fontWeight={700} color="var(--rbg-text-accent)">
                Batch #{detailBatch.batchNumber}
              </Typography>
              <Typography variant="subtitle1" fontWeight={600} color="var(--rbg-text-primary)">
                {detailBatch.batchName}
              </Typography>
            </Box>

            <Box sx={{ p: 2, bgcolor: 'var(--rbg-bg-subtle)', borderRadius: 2, border: '1px solid var(--rbg-border)' }}>
              <Typography variant="caption" color="text.secondary">
                LINKED ACADEMIC COURSE
              </Typography>
              <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)">
                {detailBatch.courseName}
              </Typography>
              {detailBatch.courseFee && (
                <Typography variant="caption" color="text.secondary">
                  Course Fee: ₹{detailBatch.courseFee.toLocaleString('en-IN')}
                </Typography>
              )}
            </Box>

            <Stack direction="row" spacing={3}>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  START DATE
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {detailBatch.startDate}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  END DATE
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {detailBatch.endDate || 'Ongoing'}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  STATUS
                </Typography>
                <Chip
                  label={detailBatch.status}
                  size="small"
                  color={getStatusChipColor(detailBatch.status)}
                  sx={{ mt: 0.5, fontWeight: 700 }}
                />
              </Box>
            </Stack>

            <Stack direction="row" spacing={3}>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  DAILY TIMING
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {detailBatch.timing}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  PRIMARY TRAINER
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {detailBatch.trainerName || 'Not Assigned'}
                </Typography>
              </Box>
            </Stack>

            <Divider />

            <Box sx={{ p: 2, bgcolor: 'var(--rbg-bg-soft-blue)', borderRadius: 2, border: '1px solid #bfdbfe' }}>
              <Typography variant="subtitle2" fontWeight={700} color="var(--rbg-text-accent)" gutterBottom>
                PHASE 5 READINESS
              </Typography>
              <Typography variant="caption" color="var(--rbg-text-accent)">
                Student IDs for this batch will follow pattern: <strong>RBG{detailBatch.batchNumber}0001</strong>, <strong>RBG{detailBatch.batchNumber}0002</strong>, etc.
              </Typography>
            </Box>
          </Stack>
        )}
      </Drawer>

      {/* Batch 360 Operational Dialog */}
      <Batch360Dialog
        open={Boolean(batch360Id)}
        batchId={batch360Id}
        onClose={() => setBatch360Id(null)}
      />
    </Box>
  );
};

export default BatchListPage;
