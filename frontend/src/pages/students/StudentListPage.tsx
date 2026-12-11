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
  Tooltip,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import VisibilityIcon from '@mui/icons-material/Visibility';
import PublishedWithChangesIcon from '@mui/icons-material/PublishedWithChanges';
import FilterAltOffIcon from '@mui/icons-material/FilterAltOff';
import PersonIcon from '@mui/icons-material/Person';
import SchoolIcon from '@mui/icons-material/School';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import { useNavigate } from 'react-router-dom';
import { studentApi } from '../../api/studentApi';
import { courseApi } from '../../api/courseApi';
import { batchApi } from '../../api/batchApi';
import { Student, StudentStatus } from '../../types/student';
import { Course } from '../../types/course';
import { Batch } from '../../types/batch';
import { useAuth } from '../../context/AuthContext';
import { StudentImportDialog } from '../../components/students/StudentImportDialog';

export const StudentListPage: React.FC = () => {
  const navigate = useNavigate();
  const { hasPermission } = useAuth();

  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [filteredBatches, setFilteredBatches] = useState<Batch[]>([]);

  const [totalElements, setTotalElements] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<string>('ALL');
  const [selectedBatch, setSelectedBatch] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedJobGuarantee, setSelectedJobGuarantee] = useState<string>('ALL');

  // Debounce search by 300ms
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(0);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  const [loading, setLoading] = useState(false);
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Status Change Dialog State
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [studentToChangeStatus, setStudentToChangeStatus] = useState<Student | null>(null);
  const [newStatus, setNewStatus] = useState<StudentStatus>('ACTIVE');
  const [importOpen, setImportOpen] = useState(false);

  // Load Filter Options
  useEffect(() => {
    const loadDropdownData = async () => {
      try {
        const [courseList, batchList] = await Promise.all([
          courseApi.getActiveCourses(),
          batchApi.getBatches({ size: 100 }),
        ]);
        setCourses(courseList);
        if (batchList?.data?.content) {
          setBatches(batchList.data.content);
          setFilteredBatches(batchList.data.content);
        }
      } catch {
        // Handled silently
      }
    };
    loadDropdownData();
  }, []);

  // Update cascading batches when course filter changes
  useEffect(() => {
    if (selectedCourse === 'ALL') {
      setFilteredBatches(batches);
    } else {
      const cId = parseInt(selectedCourse, 10);
      setFilteredBatches(batches.filter((b) => b.courseId === cId));
    }
    setSelectedBatch('ALL');
    setPage(0);
  }, [selectedCourse, batches]);

  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      const courseIdParam = selectedCourse !== 'ALL' ? parseInt(selectedCourse, 10) : undefined;
      const batchIdParam = selectedBatch !== 'ALL' ? parseInt(selectedBatch, 10) : undefined;
      const statusParam = selectedStatus !== 'ALL' ? (selectedStatus as StudentStatus) : undefined;
      const jobGuaranteeParam = selectedJobGuarantee === 'YES' ? true : selectedJobGuarantee === 'NO' ? false : undefined;

      const res = await studentApi.getStudents({
        search: debouncedSearch.trim() || undefined,
        courseId: courseIdParam,
        batchId: batchIdParam,
        status: statusParam,
        jobGuarantee: jobGuaranteeParam,
        page,
        size: pageSize,
        sortBy: 'id',
        sortDir: 'desc',
      });

      if (res.success) {
        setStudents(res.data.content);
        setTotalElements(res.data.totalElements);
      }
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: err.response?.data?.message || 'Failed to load students' });
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, debouncedSearch, selectedCourse, selectedBatch, selectedStatus, selectedJobGuarantee]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setAlertMsg({ type: 'success', message: `Copied Student ID '${code}' to clipboard` });
  };

  const handleOpenStatusDialog = (student: Student) => {
    setStudentToChangeStatus(student);
    setNewStatus(student.status);
    setStatusDialogOpen(true);
  };

  const handleConfirmStatusChange = async () => {
    if (!studentToChangeStatus) return;
    try {
      await studentApi.updateStudentStatus(studentToChangeStatus.id, newStatus);
      setAlertMsg({
        type: 'success',
        message: `Status of student ${studentToChangeStatus.studentCode} updated to ${newStatus}`,
      });
      setStatusDialogOpen(false);
      fetchStudents();
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: err.response?.data?.message || 'Failed to update student status' });
    }
  };

  const handleClearFilters = () => {
    setSearch('');
    setSelectedCourse('ALL');
    setSelectedBatch('ALL');
    setSelectedStatus('ALL');
    setSelectedJobGuarantee('ALL');
    setPage(0);
  };

  const getStatusChipColor = (status: StudentStatus) => {
    switch (status) {
      case 'ACTIVE':
        return 'success';
      case 'PLACED':
        return 'primary';
      case 'COMPLETED':
        return 'info';
      case 'DROPPED':
        return 'error';
      case 'INACTIVE':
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
            Student Management
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage student registrations, sequential RBG IDs, academic tracking, and cohort placements.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5}>
          {hasPermission('STUDENT_IMPORT') && (
            <Button
              variant="outlined"
              startIcon={<CloudUploadIcon />}
              onClick={() => setImportOpen(true)}
              sx={{ textTransform: 'none', fontWeight: 600 }}
            >
              Import Excel
            </Button>
          )}
          {hasPermission('STUDENT_CREATE') && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => navigate('/students/new')}
              sx={{ textTransform: 'none', px: 2.5, bgcolor: '#1e40af', fontWeight: 600 }}
            >
              Add Student
            </Button>
          )}
        </Stack>
      </Stack>

      {/* Notifications */}
      {alertMsg && (
        <Alert severity={alertMsg.type} sx={{ mb: 3 }} onClose={() => setAlertMsg(null)}>
          {alertMsg.message}
        </Alert>
      )}

      {/* Filters Toolbar */}
      <Card sx={{ p: 2, mb: 3, borderRadius: 2, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <Stack spacing={2}>
          <TextField
            placeholder="Search by student ID (e.g. RBG760001), name, phone, email, college..."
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

          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ xs: 'stretch', md: 'center' }} flexWrap="wrap" useFlexGap>
            <TextField
              select
              label="Course Filter"
              size="small"
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              sx={{ minWidth: { md: 180 }, width: { xs: '100%', md: 'auto' }, flexGrow: 1 }}
            >
              <MenuItem value="ALL">All Courses</MenuItem>
              {courses.map((c) => (
                <MenuItem key={c.id} value={c.id.toString()}>
                  {c.courseName}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Batch Filter"
              size="small"
              value={selectedBatch}
              onChange={(e) => {
                setSelectedBatch(e.target.value);
                setPage(0);
              }}
              sx={{ minWidth: { md: 180 }, width: { xs: '100%', md: 'auto' }, flexGrow: 1 }}
            >
              <MenuItem value="ALL">All Batches</MenuItem>
              {filteredBatches.map((b) => (
                <MenuItem key={b.id} value={b.id.toString()}>
                  #{b.batchNumber} - {b.batchName}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              select
              label="Status Filter"
              size="small"
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setPage(0);
              }}
              sx={{ minWidth: { md: 140 }, width: { xs: '100%', md: 'auto' } }}
            >
              <MenuItem value="ALL">All Statuses</MenuItem>
              <MenuItem value="ACTIVE">ACTIVE</MenuItem>
              <MenuItem value="PLACED">PLACED</MenuItem>
              <MenuItem value="COMPLETED">COMPLETED</MenuItem>
              <MenuItem value="DROPPED">DROPPED</MenuItem>
              <MenuItem value="INACTIVE">INACTIVE</MenuItem>
            </TextField>

            <TextField
              select
              label="Job Guarantee"
              size="small"
              value={selectedJobGuarantee}
              onChange={(e) => {
                setSelectedJobGuarantee(e.target.value);
                setPage(0);
              }}
              sx={{ minWidth: { md: 140 }, width: { xs: '100%', md: 'auto' } }}
            >
              <MenuItem value="ALL">All</MenuItem>
              <MenuItem value="YES">Yes</MenuItem>
              <MenuItem value="NO">No</MenuItem>
            </TextField>

            <Button
              variant="outlined"
              color="inherit"
              startIcon={<FilterAltOffIcon />}
              onClick={handleClearFilters}
              sx={{ textTransform: 'none', height: 40, whiteSpace: 'nowrap', width: { xs: '100%', md: 'auto' } }}
            >
              Clear
            </Button>
          </Stack>
        </Stack>
      </Card>

      {/* Student Table */}
      <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
        <Table>
          <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Student ID</TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Full Name</TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Contact</TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Course & Batch</TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Qualification</TableCell>
              <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Job Guarantee</TableCell>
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
                    Loading students...
                  </Typography>
                </TableCell>
              </TableRow>
            ) : students.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                  <PersonIcon sx={{ fontSize: 48, color: '#94a3b8', mb: 1 }} />
                  <Typography variant="subtitle1" fontWeight={600} color="text.secondary">
                    No students found
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Try adjusting filters or register a new student.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              students.map((student) => (
                <TableRow key={student.id} hover>
                  <TableCell>
                    <Stack direction="row" spacing={0.5} alignItems="center">
                      <Chip
                        label={student.studentCode}
                        size="small"
                        color="primary"
                        sx={{ fontWeight: 700, letterSpacing: 0.5, bgcolor: '#1e40af' }}
                      />
                      <Tooltip title="Copy Student ID">
                        <IconButton
                          size="small"
                          onClick={() => handleCopyCode(student.studentCode)}
                          sx={{ color: '#64748b' }}
                        >
                          <ContentCopyIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                  <TableCell sx={{ fontWeight: 600, color: 'var(--rbg-text-heading)' }}>
                    {student.fullName}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={500}>
                      {student.phone}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      {student.email}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={0.5} alignItems="center">
                      <SchoolIcon sx={{ fontSize: 16, color: '#64748b' }} />
                      <Typography variant="body2" fontWeight={600} noWrap sx={{ maxWidth: 160 }}>
                        {student.courseName}
                      </Typography>
                    </Stack>
                    <Typography variant="caption" color="text.secondary">
                      Batch #{student.batchNumber}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{student.qualification}</Typography>
                    {student.stream && (
                      <Typography variant="caption" color="text.secondary">
                        {student.stream}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={student.jobGuarantee ? 'Yes' : 'No'}
                      size="small"
                      color={student.jobGuarantee ? 'success' : 'default'}
                      variant={student.jobGuarantee ? 'filled' : 'outlined'}
                      sx={{ fontSize: '0.75rem', fontWeight: 600 }}
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={student.status}
                      size="small"
                      color={getStatusChipColor(student.status)}
                      sx={{ fontWeight: 700, fontSize: '0.75rem' }}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                      <Tooltip title="View 360° Profile">
                        <IconButton
                          size="small"
                          color="primary"
                          data-testid="view-student-btn"
                          onClick={() => navigate(`/students/${student.id}`)}
                        >
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {hasPermission('STUDENT_UPDATE') && (
                        <Tooltip title="Change Status">
                          <IconButton
                            size="small"
                            color="info"
                            onClick={() => handleOpenStatusDialog(student)}
                          >
                            <PublishedWithChangesIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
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

      {/* Change Status Dialog */}
      <Dialog open={statusDialogOpen} onClose={() => setStatusDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          Update Student Status
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Set student status for <strong>{studentToChangeStatus?.fullName}</strong> ({studentToChangeStatus?.studentCode}):
          </Typography>
          <TextField
            select
            fullWidth
            label="Enrollment Status"
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as StudentStatus)}
          >
            <MenuItem value="ACTIVE">ACTIVE (Enrolled & Attending)</MenuItem>
            <MenuItem value="PLACED">PLACED (Secured Employment)</MenuItem>
            <MenuItem value="COMPLETED">COMPLETED (Course Finished)</MenuItem>
            <MenuItem value="DROPPED">DROPPED (Discontinued)</MenuItem>
            <MenuItem value="INACTIVE">INACTIVE (Temporarily On Hold)</MenuItem>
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

      {/* Bulk Student Import Dialog */}
      <StudentImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImportSuccess={fetchStudents}
      />
    </Box>
  );
};

export default StudentListPage;
