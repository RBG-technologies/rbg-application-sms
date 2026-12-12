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
  Switch,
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
  List,
  ListItem,
  ListItemText,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CloseIcon from '@mui/icons-material/Close';
import SchoolIcon from '@mui/icons-material/School';
import ClassIcon from '@mui/icons-material/Class';
import { courseApi } from '../../api/courseApi';
import { Course, CreateCoursePayload, UpdateCoursePayload } from '../../types/course';
import { Batch } from '../../types/batch';
import { useAuth } from '../../context/AuthContext';

export const CourseListPage: React.FC = () => {
  const { hasPermission } = useAuth();

  const [courses, setCourses] = useState<Course[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [loading, setLoading] = useState(false);
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form Modal State
  const [formOpen, setFormOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [formData, setFormData] = useState({
    courseName: '',
    description: '',
    duration: '',
    fee: '',
    active: true,
  });
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});

  // Status Confirmation State
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [courseToToggle, setCourseToToggle] = useState<Course | null>(null);

  // Details Drawer State
  const [detailsDrawerOpen, setDetailsDrawerOpen] = useState(false);
  const [detailCourse, setDetailCourse] = useState<Course | null>(null);
  const [associatedBatches, setAssociatedBatches] = useState<Batch[]>([]);
  const [loadingBatches, setLoadingBatches] = useState(false);

  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
      const activeParam = statusFilter === 'ACTIVE' ? true : statusFilter === 'INACTIVE' ? false : undefined;
      const res = await courseApi.getCourses({
        search: search.trim() || undefined,
        active: activeParam,
        page,
        size: pageSize,
        sortBy: 'courseName',
        sortDir: 'asc',
      });
      if (res.success) {
        setCourses(res.data.content);
        setTotalElements(res.data.totalElements);
      }
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: err.response?.data?.message || 'Failed to load courses' });
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, statusFilter]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const handleOpenCreateModal = () => {
    setIsEditMode(false);
    setSelectedCourse(null);
    setFormData({
      courseName: '',
      description: '',
      duration: '',
      fee: '',
      active: true,
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const handleOpenEditModal = (course: Course) => {
    setIsEditMode(true);
    setSelectedCourse(course);
    setFormData({
      courseName: course.courseName,
      description: course.description || '',
      duration: course.duration,
      fee: course.fee.toString(),
      active: course.active,
    });
    setFormErrors({});
    setFormOpen(true);
  };

  const validateForm = () => {
    const errors: { [key: string]: string } = {};
    if (!formData.courseName.trim()) {
      errors.courseName = 'Course name is required';
    }
    if (!formData.duration.trim()) {
      errors.duration = 'Duration is required (e.g. 6 Months)';
    }
    if (!formData.fee.trim()) {
      errors.fee = 'Course fee is required';
    } else {
      const num = parseFloat(formData.fee);
      if (isNaN(num) || num < 0) {
        errors.fee = 'Fee must be a valid positive number';
      }
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveCourse = async () => {
    if (!validateForm()) return;

    try {
      if (isEditMode && selectedCourse) {
        const payload: UpdateCoursePayload = {
          courseName: formData.courseName.trim(),
          description: formData.description.trim() || undefined,
          duration: formData.duration.trim(),
          fee: parseFloat(formData.fee),
        };
        await courseApi.updateCourse(selectedCourse.id, payload);
        setAlertMsg({ type: 'success', message: 'Course updated successfully' });
      } else {
        const payload: CreateCoursePayload = {
          courseName: formData.courseName.trim(),
          description: formData.description.trim() || undefined,
          duration: formData.duration.trim(),
          fee: parseFloat(formData.fee),
          active: formData.active,
        };
        await courseApi.createCourse(payload);
        setAlertMsg({ type: 'success', message: 'Course created successfully' });
      }
      setFormOpen(false);
      fetchCourses();
    } catch (err: any) {
      setAlertMsg({
        type: 'error',
        message: err.response?.data?.message || 'Failed to save course. Check duplicate names.',
      });
    }
  };

  const handleStatusToggleRequest = (course: Course) => {
    setCourseToToggle(course);
    setConfirmDialogOpen(true);
  };

  const handleConfirmStatusToggle = async () => {
    if (!courseToToggle) return;
    try {
      const nextStatus = !courseToToggle.active;
      await courseApi.updateCourseStatus(courseToToggle.id, nextStatus);
      setAlertMsg({
        type: 'success',
        message: `Course '${courseToToggle.courseName}' ${nextStatus ? 'activated' : 'deactivated'} successfully`,
      });
      setConfirmDialogOpen(false);
      fetchCourses();
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: err.response?.data?.message || 'Failed to update course status' });
      setConfirmDialogOpen(false);
    }
  };

  const handleViewDetails = async (course: Course) => {
    setDetailCourse(course);
    setDetailsDrawerOpen(true);
    try {
      setLoadingBatches(true);
      const batches = await courseApi.getBatchesByCourseId(course.id);
      setAssociatedBatches(batches);
    } catch (err: any) {
      setAssociatedBatches([]);
    } finally {
      setLoadingBatches(false);
    }
  };

  return (
    <Box sx={{ p: { xs: 0, md: 1 } }}>
      {/* Header */}
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} mb={3} gap={2}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h5" fontWeight={700} color="var(--rbg-text-primary)">
            Course Management
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage academic courses, training tracks, duration, fees, and active curricula.
          </Typography>
        </Box>
        {hasPermission('COURSE_CREATE') && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleOpenCreateModal}
            sx={{ textTransform: 'none', px: 2.5, bgcolor: '#1e40af', fontWeight: 600 }}
          >
            Add Course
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
            placeholder="Search by course name or description..."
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
            label="Status Filter"
            size="small"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as any);
              setPage(0);
            }}
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="ALL">All Statuses</MenuItem>
            <MenuItem value="ACTIVE">Active Courses</MenuItem>
            <MenuItem value="INACTIVE">Inactive Courses</MenuItem>
          </TextField>
        </Stack>
      </Card>

      {/* Course Data Table */}
      <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
        <Table>
          <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Course Name</TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Duration</TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Fee (INR)</TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }} align="center">
                Total Batches
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }} align="center">
                Active Batches
              </TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }} align="right">
                Actions
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                  <CircularProgress size={36} />
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Loading courses...
                  </Typography>
                </TableCell>
              </TableRow>
            ) : courses.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                  <SchoolIcon sx={{ fontSize: 48, color: '#94a3b8', mb: 1 }} />
                  <Typography variant="subtitle1" fontWeight={600} color="text.secondary">
                    No courses found
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Try adjusting your search criteria or add a new course.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              courses.map((course) => (
                <TableRow key={course.id} hover>
                  <TableCell sx={{ fontWeight: 600, color: 'var(--rbg-text-heading)' }}>
                    {course.courseName}
                    {course.description && (
                      <Typography variant="caption" display="block" color="text.secondary" noWrap sx={{ maxWidth: 280 }}>
                        {course.description}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>{course.duration}</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>₹{course.fee?.toLocaleString('en-IN')}</TableCell>
                  <TableCell align="center">
                    <Chip label={course.totalBatches ?? 0} size="small" variant="outlined" />
                  </TableCell>
                  <TableCell align="center">
                    <Chip label={course.activeBatches ?? 0} size="small" color="primary" sx={{ fontWeight: 600 }} />
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Chip
                        label={course.active ? 'Active' : 'Inactive'}
                        size="small"
                        color={course.active ? 'success' : 'default'}
                        variant={course.active ? 'filled' : 'outlined'}
                        sx={{ fontWeight: 600 }}
                      />
                      {hasPermission('COURSE_UPDATE') && (
                        <Switch
                          size="small"
                          checked={course.active}
                          onChange={() => handleStatusToggleRequest(course)}
                          color="success"
                        />
                      )}
                    </Stack>
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} justifyContent="flex-end">
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={() => handleViewDetails(course)}
                        title="View Course Details & Batches"
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                      {hasPermission('COURSE_UPDATE') && (
                        <IconButton
                          size="small"
                          color="secondary"
                          onClick={() => handleOpenEditModal(course)}
                          title="Edit Course"
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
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

      {/* Add / Edit Course Dialog */}
      <Dialog open={formOpen} onClose={() => setFormOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>
          {isEditMode ? `Edit Course: ${selectedCourse?.courseName}` : 'Add New Academic Course'}
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ pt: 2.5 }}>
          <Stack spacing={2.5}>
            <TextField
              label="Course Name"
              required
              fullWidth
              value={formData.courseName}
              onChange={(e) => setFormData({ ...formData, courseName: e.target.value })}
              error={Boolean(formErrors.courseName)}
              helperText={formErrors.courseName}
              placeholder="e.g. Java Full Stack Specialization"
            />
            <TextField
              label="Description / Track Details"
              fullWidth
              multiline
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Covered technologies, curriculum topics, prerequisites..."
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Duration"
                required
                fullWidth
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                error={Boolean(formErrors.duration)}
                helperText={formErrors.duration || 'e.g. 6 Months, 12 Weeks'}
              />
              <TextField
                label="Standard Course Fee (INR)"
                required
                fullWidth
                type="number"
                value={formData.fee}
                onChange={(e) => setFormData({ ...formData, fee: e.target.value })}
                error={Boolean(formErrors.fee)}
                helperText={formErrors.fee}
                InputProps={{
                  startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                }}
              />
            </Stack>
            {!isEditMode && (
              <Stack direction="row" spacing={1} alignItems="center">
                <Typography variant="body2" fontWeight={600}>
                  Active Status:
                </Typography>
                <Switch
                  checked={formData.active}
                  onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  color="primary"
                />
                <Typography variant="caption" color="text.secondary">
                  {formData.active ? 'Available for new batches immediately' : 'Inactive on creation'}
                </Typography>
              </Stack>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setFormOpen(false)} color="inherit" sx={{ textTransform: 'none' }}>
            Cancel
          </Button>
          <Button
            onClick={handleSaveCourse}
            variant="contained"
            sx={{ bgcolor: '#1e40af', textTransform: 'none', px: 3 }}
          >
            {isEditMode ? 'Update Course' : 'Create Course'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Deactivate/Activate Confirmation Dialog */}
      <Dialog open={confirmDialogOpen} onClose={() => setConfirmDialogOpen(false)}>
        <DialogTitle sx={{ fontWeight: 700 }}>
          {courseToToggle?.active ? 'Deactivate Course?' : 'Activate Course?'}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            {courseToToggle?.active
              ? `Deactivating '${courseToToggle?.courseName}' will make it unavailable for new batch creations. Existing batches and enrolled students will not be affected.`
              : `Activating '${courseToToggle?.courseName}' will make it available for new batch scheduling across all branches.`}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setConfirmDialogOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button
            onClick={handleConfirmStatusToggle}
            variant="contained"
            color={courseToToggle?.active ? 'warning' : 'success'}
          >
            Confirm
          </Button>
        </DialogActions>
      </Dialog>

      {/* Course Details & Batches Drawer */}
      <Drawer
        anchor="right"
        open={detailsDrawerOpen}
        onClose={() => setDetailsDrawerOpen(false)}
        PaperProps={{ sx: { width: { xs: '100%', sm: 480 }, p: 3 } }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6" fontWeight={700}>
            Course Overview
          </Typography>
          <IconButton onClick={() => setDetailsDrawerOpen(false)} size="small">
            <CloseIcon />
          </IconButton>
        </Stack>
        <Divider sx={{ mb: 2 }} />

        {detailCourse && (
          <Stack spacing={2.5}>
            <Box>
              <Typography variant="caption" color="text.secondary">
                COURSE NAME
              </Typography>
              <Typography variant="h6" fontWeight={700} color="var(--rbg-text-accent)">
                {detailCourse.courseName}
              </Typography>
            </Box>

            {detailCourse.description && (
              <Box>
                <Typography variant="caption" color="text.secondary">
                  DESCRIPTION
                </Typography>
                <Typography variant="body2" color="var(--rbg-text-secondary)">
                  {detailCourse.description}
                </Typography>
              </Box>
            )}

            <Stack direction="row" spacing={3}>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  DURATION
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {detailCourse.duration}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  FEE
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  ₹{detailCourse.fee?.toLocaleString('en-IN')}
                </Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary">
                  STATUS
                </Typography>
                <Chip
                  label={detailCourse.active ? 'ACTIVE' : 'INACTIVE'}
                  size="small"
                  color={detailCourse.active ? 'success' : 'default'}
                  sx={{ mt: 0.5, fontWeight: 600 }}
                />
              </Box>
            </Stack>

            <Divider />

            {/* Associated Batches List */}
            <Box>
              <Stack direction="row" alignItems="center" spacing={1} mb={1.5}>
                <ClassIcon color="primary" fontSize="small" />
                <Typography variant="subtitle2" fontWeight={700} color="var(--rbg-text-primary)">
                  Associated Batches ({associatedBatches.length})
                </Typography>
              </Stack>

              {loadingBatches ? (
                <Box textAlign="center" py={3}>
                  <CircularProgress size={24} />
                </Box>
              ) : associatedBatches.length === 0 ? (
                <Paper variant="outlined" sx={{ p: 2.5, textAlign: 'center', bgcolor: 'var(--rbg-bg-subtle)', borderRadius: 2 }}>
                  <Typography variant="body2" color="text.secondary">
                    No batches scheduled under this course yet.
                  </Typography>
                </Paper>
              ) : (
                <List dense disablePadding>
                  {associatedBatches.map((b) => (
                    <ListItem
                      key={b.id}
                      sx={{
                        bgcolor: 'var(--rbg-bg-subtle)',
                        borderRadius: 1.5,
                        mb: 1,
                        border: '1px solid var(--rbg-border)',
                      }}
                    >
                      <ListItemText
                        primary={
                          <Typography variant="body2" fontWeight={600}>
                            Batch #{b.batchNumber}: {b.batchName}
                          </Typography>
                        }
                        secondary={`Timing: ${b.timing} | Trainer: ${b.trainerName || 'Unassigned'}`}
                      />
                      <Chip
                        label={b.status}
                        size="small"
                        color={
                          b.status === 'ACTIVE'
                            ? 'success'
                            : b.status === 'PLANNED'
                            ? 'info'
                            : b.status === 'COMPLETED'
                            ? 'primary'
                            : 'error'
                        }
                        sx={{ fontSize: '0.7rem', fontWeight: 600 }}
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </Box>
          </Stack>
        )}
      </Drawer>
    </Box>
  );
};

export default CourseListPage;
