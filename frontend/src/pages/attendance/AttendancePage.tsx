import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Button,
  TextField,
  MenuItem,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  RadioGroup,
  FormControlLabel,
  Radio,
  CircularProgress,
  Alert,
  Snackbar,
  Paper
} from '@mui/material';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import SaveIcon from '@mui/icons-material/Save';
import { courseApi } from '../../api/courseApi';
import { batchApi } from '../../api/batchApi';
import { attendanceApi } from '../../api/attendanceApi';
import { Course } from '../../types/course';
import { Batch } from '../../types/batch';
import {
  AttendanceRecordDto,
  AttendanceStatus,
  DayStatusDto,
  ProgramType
} from '../../types/attendance';
import { AddJobGuaranteeStudentModal } from './AddJobGuaranteeStudentModal';
import { HolidayManagerModal } from './HolidayManagerModal';
import { MonthlyMatrixView } from './MonthlyMatrixView';
import { useAuth } from '../../context/AuthContext';

export const AttendancePage: React.FC = () => {
  const { hasPermission } = useAuth();

  // Navigation & view states
  const [activeTab, setActiveTab] = useState<'DAILY' | 'MONTHLY'>('DAILY');
  const [programType, setProgramType] = useState<ProgramType>('MAIN_COURSE');

  // Filters
  const [selectedCourseId, setSelectedCourseId] = useState<number | ''>('');
  const [selectedBatchId, setSelectedBatchId] = useState<number | ''>('');
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Dropdown options
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);

  // Attendance Records
  const [records, setRecords] = useState<AttendanceRecordDto[]>([]);
  const [dayStatus, setDayStatus] = useState<DayStatusDto | null>(null);

  // Modals
  const [addStudentModalOpen, setAddStudentModalOpen] = useState(false);
  const [holidayModalOpen, setHolidayModalOpen] = useState(false);

  // Feedback states
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' | 'info' }>({
    open: false,
    message: '',
    severity: 'success'
  });

  // 1. Initial Load: Courses & Day Status
  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    checkDayStatus(selectedDate, programType);
  }, [selectedDate, programType]);

  // When course changes, load batches
  useEffect(() => {
    if (selectedCourseId) {
      loadBatches(Number(selectedCourseId));
    } else {
      setBatches([]);
      setSelectedBatchId('');
    }
  }, [selectedCourseId]);

  // When batch or date or program changes, load attendance
  useEffect(() => {
    if (programType === 'MAIN_COURSE') {
      if (selectedBatchId && selectedDate) {
        loadBatchAttendance(Number(selectedBatchId), selectedDate);
      } else {
        setRecords([]);
      }
    } else {
      // JOB_GUARANTEE
      if (selectedDate) {
        loadJobGuaranteeAttendance();
      }
    }
  }, [programType, selectedBatchId, selectedDate, selectedCourseId]);

  const loadCourses = async () => {
    try {
      const data = await courseApi.getActiveCourses();
      setCourses(data);
      if (data.length > 0 && programType === 'MAIN_COURSE') {
        setSelectedCourseId(data[0].id);
      }
    } catch (err) {
      console.error('Failed to load courses', err);
    }
  };

  const loadBatches = async (courseId: number) => {
    try {
      const data = await batchApi.getBatchesByCourse(courseId);
      setBatches(data);
      if (data.length > 0 && programType === 'MAIN_COURSE') {
        setSelectedBatchId(data[0].id);
      } else {
        setSelectedBatchId('');
      }
    } catch (err) {
      console.error('Failed to load batches', err);
    }
  };

  const checkDayStatus = async (date: string, prog: ProgramType) => {
    try {
      const status = await attendanceApi.getDayStatus(date, prog);
      setDayStatus(status);
    } catch (err) {
      console.error('Failed to check day status', err);
    }
  };

  const loadBatchAttendance = async (batchId: number, date: string) => {
    try {
      setLoading(true);
      setError(null);
      const data = await attendanceApi.getBatchAttendance(batchId, date, 'MAIN_COURSE');
      setRecords(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load batch attendance');
    } finally {
      setLoading(false);
    }
  };

  const loadJobGuaranteeAttendance = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await attendanceApi.getJobGuaranteeAttendance(
        selectedDate,
        selectedCourseId ? Number(selectedCourseId) : undefined,
        selectedBatchId ? Number(selectedBatchId) : undefined,
        searchQuery || undefined
      );
      setRecords(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load Job Guarantee attendance');
    } finally {
      setLoading(false);
    }
  };

  // Status Change handlers
  const handleStatusChange = (studentId: number, newStatus: AttendanceStatus) => {
    setRecords((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, status: newStatus } : r))
    );
  };

  const handleRemarksChange = (studentId: number, remarks: string) => {
    setRecords((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, remarks } : r))
    );
  };

  const handleMarkAll = (status: AttendanceStatus) => {
    setRecords((prev) => prev.map((r) => ({ ...r, status })));
  };

  const handleClearAll = () => {
    setRecords((prev) => prev.map((r) => ({ ...r, status: null })));
  };

  // Save Bulk Attendance
  const handleSaveAttendance = async () => {
    if (records.length === 0) return;

    // Filter students with status marked
    const markedRecords = records.filter((r) => r.status !== null);
    if (markedRecords.length === 0) {
      setSnackbar({
        open: true,
        message: 'Please mark attendance status for at least one student before saving.',
        severity: 'info'
      });
      return;
    }

    try {
      setSaving(true);
      await attendanceApi.saveBulkAttendance({
        attendanceDate: selectedDate,
        programType: programType,
        batchId: programType === 'MAIN_COURSE' ? Number(selectedBatchId) : undefined,
        records: markedRecords.map((r) => ({
          studentId: r.studentId,
          status: r.status as AttendanceStatus,
          remarks: r.remarks
        }))
      });

      setSnackbar({
        open: true,
        message: `Attendance saved successfully for ${markedRecords.length} student(s)!`,
        severity: 'success'
      });

      // Reload
      if (programType === 'MAIN_COURSE' && selectedBatchId) {
        await loadBatchAttendance(Number(selectedBatchId), selectedDate);
      } else {
        await loadJobGuaranteeAttendance();
      }
    } catch (err: any) {
      setSnackbar({
        open: true,
        message: err.response?.data?.message || 'Failed to save attendance',
        severity: 'error'
      });
    } finally {
      setSaving(false);
    }
  };

  // Dynamic Statistics
  const totalStudents = records.length;
  const presentCount = records.filter((r) => r.status === 'PRESENT').length;
  const absentCount = records.filter((r) => r.status === 'ABSENT').length;
  const leaveCount = records.filter((r) => r.status === 'LEAVE').length;
  const considered = presentCount + absentCount;
  const attendancePercentage = considered > 0 ? Math.round((presentCount / considered) * 10000) / 100 : 100;

  return (
    <Box sx={{ p: { xs: 0, md: 1 } }}>
      {/* Header */}
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} mb={3} spacing={2}>
        <Box>
          <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)" gutterBottom>
            Attendance Management
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Record and manage daily & monthly attendance for Main Courses and Job Guarantee cohorts.
          </Typography>
        </Box>

        {/* View and Calendar Action */}
        <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
          <ToggleButtonGroup
            value={activeTab}
            exclusive
            onChange={(_, val) => val && setActiveTab(val)}
            size="small"
            sx={{ bgcolor: 'var(--rbg-bg-surface)' }}
          >
            <ToggleButton value="DAILY" sx={{ textTransform: 'none', fontWeight: 600, px: 2, whiteSpace: 'nowrap' }}>
              Daily Attendance
            </ToggleButton>
            <ToggleButton value="MONTHLY" sx={{ textTransform: 'none', fontWeight: 600, px: 2, whiteSpace: 'nowrap' }}>
              Monthly Matrix
            </ToggleButton>
          </ToggleButtonGroup>

          <Button
            variant="outlined"
            size="small"
            startIcon={<EventBusyIcon />}
            onClick={() => setHolidayModalOpen(true)}
            sx={{ textTransform: 'none', bgcolor: 'var(--rbg-bg-surface)', whiteSpace: 'nowrap' }}
          >
            Holidays & Overrides
          </Button>
        </Stack>
      </Stack>

      {/* Program Selector */}
      <Card sx={{ mb: 3, borderRadius: 3, border: '1px solid var(--rbg-border)', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <CardContent sx={{ p: 2 }}>
          <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', md: 'center' }} spacing={2}>
            {/* Program Type Tabs */}
            <ToggleButtonGroup
              value={programType}
              exclusive
              onChange={(_, val) => {
                if (val) {
                  setProgramType(val);
                  setRecords([]);
                }
              }}
              color="primary"
              sx={{ bgcolor: 'var(--rbg-bg-subtle)', width: { xs: '100%', sm: 'auto' }, flexWrap: { xs: 'wrap', sm: 'nowrap' } }}
            >
              <ToggleButton
                value="MAIN_COURSE"
                sx={{
                  textTransform: 'none',
                  fontWeight: 700,
                  px: { xs: 1.5, sm: 3 },
                  py: 1,
                  fontSize: { xs: '0.82rem', sm: '0.95rem' },
                  whiteSpace: 'nowrap',
                  flex: { xs: 1, sm: 'initial' },
                }}
              >
                Main Course Attendance
              </ToggleButton>
              <ToggleButton
                value="JOB_GUARANTEE"
                sx={{
                  textTransform: 'none',
                  fontWeight: 700,
                  px: { xs: 1.5, sm: 3 },
                  py: 1,
                  fontSize: { xs: '0.82rem', sm: '0.95rem' },
                  whiteSpace: 'nowrap',
                  flex: { xs: 1, sm: 'initial' },
                }}
              >
                Job Guarantee Attendance
              </ToggleButton>
            </ToggleButtonGroup>

            {/* Job Guarantee Action Button */}
            {programType === 'JOB_GUARANTEE' && hasPermission('JOB_GUARANTEE_ENROLL') && (
              <Button
                variant="contained"
                startIcon={<PersonAddIcon />}
                onClick={() => setAddStudentModalOpen(true)}
                sx={{ bgcolor: '#1e40af', textTransform: 'none', fontWeight: 700, px: 2.5 }}
              >
                + Add Student
              </Button>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Filter Bar */}
      <Card sx={{ mb: 3, borderRadius: 3, border: '1px solid var(--rbg-border)' }}>
        <CardContent sx={{ p: 2.5 }}>
          <Grid container spacing={2} alignItems="center">
            {/* Course Selector */}
            <Grid item xs={12} sm={6} md={programType === 'MAIN_COURSE' ? 3.5 : 3}>
              <TextField
                select
                fullWidth
                size="small"
                label={programType === 'MAIN_COURSE' ? 'Select Course *' : 'Filter by Main Course'}
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value ? Number(e.target.value) : '')}
              >
                {programType === 'JOB_GUARANTEE' && <MenuItem value="">All Courses</MenuItem>}
                {courses.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.courseName}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            {/* Batch Selector */}
            <Grid item xs={12} sm={6} md={programType === 'MAIN_COURSE' ? 3.5 : 3}>
              <TextField
                select
                fullWidth
                size="small"
                label={programType === 'MAIN_COURSE' ? 'Select Batch *' : 'Filter by Batch'}
                value={selectedBatchId}
                onChange={(e) => setSelectedBatchId(e.target.value ? Number(e.target.value) : '')}
                disabled={programType === 'MAIN_COURSE' && !selectedCourseId}
              >
                {programType === 'JOB_GUARANTEE' && <MenuItem value="">All Batches</MenuItem>}
                {batches.map((b) => (
                  <MenuItem key={b.id} value={b.id}>
                    Batch #{b.batchNumber} ({b.batchName})
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            {/* Date Selector */}
            <Grid item xs={12} sm={6} md={3}>
              <TextField
                fullWidth
                size="small"
                type="date"
                label="Attendance Date *"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            {/* Search Filter for Job Guarantee */}
            {programType === 'JOB_GUARANTEE' && (
              <Grid item xs={12} sm={6} md={3}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search ID, Name, Batch..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </Grid>
            )}
          </Grid>
        </CardContent>
      </Card>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Day Status Banner (Sundays / Holidays / No-Class) */}
      {dayStatus && !dayStatus.canMarkAttendance && (
        <Alert
          severity={dayStatus.isSunday ? 'warning' : 'info'}
          icon={<WarningAmberIcon />}
          sx={{
            mb: 3,
            borderRadius: 2,
            flexWrap: { xs: 'wrap', sm: 'nowrap' },
            '& .MuiAlert-action': {
              pl: { xs: 0, sm: 2 },
              pt: { xs: 1, sm: 0 },
              alignItems: 'center',
            },
          }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => setHolidayModalOpen(true)}
              sx={{ textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}
            >
              Add Class Override
            </Button>
          }
        >
          <strong>
            {dayStatus.isSunday
              ? 'SUNDAY — No regular class scheduled today.'
              : `${dayStatus.dayType}: ${dayStatus.holidayName || 'Holiday'}.`}
          </strong>{' '}
          Students are not counted as absent. Attendance marking is disabled unless an override is set.
        </Alert>
      )}

      {/* Main View Switcher: DAILY vs MONTHLY */}
      {activeTab === 'MONTHLY' ? (
        <MonthlyMatrixView
          programType={programType}
          batchId={selectedBatchId ? Number(selectedBatchId) : undefined}
          courseId={selectedCourseId ? Number(selectedCourseId) : undefined}
        />
      ) : (
        <>
          {/* Summary Dashboard Cards */}
          <Grid container spacing={2} mb={3}>
            <Grid item xs={6} sm={2.4}>
              <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', bgcolor: 'var(--rbg-bg-subtle)', borderRadius: 2 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                  TOTAL STUDENTS
                </Typography>
                <Typography variant="h5" fontWeight={800} color="var(--rbg-text-primary)" mt={0.5}>
                  {totalStudents}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={6} sm={2.4}>
              <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', bgcolor: 'var(--rbg-bg-soft-green)', borderRadius: 2 }}>
                <Typography variant="caption" color="success.main" fontWeight={600}>
                  PRESENT TODAY
                </Typography>
                <Typography variant="h5" fontWeight={800} color="success.main" mt={0.5}>
                  {presentCount}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={6} sm={2.4}>
              <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', bgcolor: 'var(--rbg-bg-soft-red)', borderRadius: 2 }}>
                <Typography variant="caption" color="error.main" fontWeight={600}>
                  ABSENT TODAY
                </Typography>
                <Typography variant="h5" fontWeight={800} color="error.main" mt={0.5}>
                  {absentCount}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={6} sm={2.4}>
              <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', bgcolor: 'var(--rbg-bg-soft-amber)', borderRadius: 2 }}>
                <Typography variant="caption" color="warning.main" fontWeight={600}>
                  ON LEAVE
                </Typography>
                <Typography variant="h5" fontWeight={800} color="warning.main" mt={0.5}>
                  {leaveCount}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={2.4}>
              <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', bgcolor: 'var(--rbg-bg-soft-blue)', borderRadius: 2 }}>
                <Typography variant="caption" color="var(--rbg-text-accent)" fontWeight={600}>
                  ATTENDANCE %
                </Typography>
                <Typography variant="h5" fontWeight={800} color="var(--rbg-text-accent)" mt={0.5}>
                  {attendancePercentage}%
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          {/* Quick Mark All Controls & Save Button */}
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems="center"
            spacing={2}
            mb={2}
          >
            <Stack direction="row" spacing={1} flexWrap="wrap">
              <Button
                variant="outlined"
                size="small"
                color="success"
                startIcon={<CheckCircleIcon />}
                onClick={() => handleMarkAll('PRESENT')}
                disabled={Boolean(records.length === 0 || (dayStatus && !dayStatus.canMarkAttendance))}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Mark All Present
              </Button>
              <Button
                variant="outlined"
                size="small"
                color="error"
                startIcon={<CancelIcon />}
                onClick={() => handleMarkAll('ABSENT')}
                disabled={Boolean(records.length === 0 || (dayStatus && !dayStatus.canMarkAttendance))}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Mark All Absent
              </Button>
              <Button
                variant="outlined"
                size="small"
                color="warning"
                onClick={() => handleMarkAll('LEAVE')}
                disabled={Boolean(records.length === 0 || (dayStatus && !dayStatus.canMarkAttendance))}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Mark All Leave
              </Button>
              <Button
                variant="text"
                size="small"
                color="inherit"
                onClick={handleClearAll}
                disabled={records.length === 0}
                sx={{ textTransform: 'none' }}
              >
                Clear
              </Button>
            </Stack>

            {hasPermission('ATTENDANCE_CREATE') && (
              <Button
                variant="contained"
                startIcon={saving ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
                onClick={handleSaveAttendance}
                disabled={Boolean(records.length === 0 || saving || (dayStatus && !dayStatus.canMarkAttendance))}
                sx={{
                  bgcolor: '#1e40af',
                  textTransform: 'none',
                  fontWeight: 700,
                  px: 3,
                  py: 0.9,
                  boxShadow: '0 2px 4px rgba(30,64,175,0.2)'
                }}
              >
                Save Attendance
              </Button>
            )}
          </Stack>

          {/* Attendance Table */}
          <TableContainer component={Card} sx={{ borderRadius: 3, border: '1px solid var(--rbg-border)' }}>
            <Table size="medium">
              <TableHead>
                <TableRow sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                  <TableCell sx={{ fontWeight: 700, width: 140 }}>Student ID</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Student Name</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Main Course</TableCell>
                  <TableCell sx={{ fontWeight: 700, width: 120 }}>Batch</TableCell>
                  <TableCell sx={{ fontWeight: 700, width: 320 }} align="center">
                    Attendance Status
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700, width: 220 }}>Remarks</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                      <CircularProgress size={32} />
                    </TableCell>
                  </TableRow>
                ) : programType === 'MAIN_COURSE' && !selectedBatchId ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                      Please select a course and batch to load student attendance.
                    </TableCell>
                  </TableRow>
                ) : records.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                      {programType === 'JOB_GUARANTEE'
                        ? 'No active Job Guarantee students found. Click "+ Add Student" above to enroll students.'
                        : 'No active students found in this batch.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  records.map((r) => {
                    return (
                      <TableRow
                        key={r.studentId}
                        hover
                        sx={{
                          bgcolor:
                            r.status === 'PRESENT'
                              ? 'rgba(220, 252, 231, 0.2)'
                              : r.status === 'ABSENT'
                              ? 'rgba(254, 226, 226, 0.2)'
                              : r.status === 'LEAVE'
                              ? 'rgba(254, 243, 199, 0.2)'
                              : undefined
                        }}
                      >
                        <TableCell>
                          <Chip
                            label={r.studentCode}
                            size="small"
                            sx={{ bgcolor: '#1e3a8a', color: '#fff', fontWeight: 800, fontSize: '0.8rem' }}
                          />
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{r.studentName}</TableCell>
                        <TableCell>{r.courseName}</TableCell>
                        <TableCell>
                          <Chip label={`Batch ${r.batchNumber}`} size="small" variant="outlined" />
                        </TableCell>
                        <TableCell align="center">
                          <RadioGroup
                            row
                            value={r.status || ''}
                            onChange={(e) => handleStatusChange(r.studentId, e.target.value as AttendanceStatus)}
                            sx={{ justifyContent: 'center' }}
                          >
                            <FormControlLabel
                              value="PRESENT"
                              control={
                                <Radio
                                  size="small"
                                  color="success"
                                  disabled={dayStatus ? !dayStatus.canMarkAttendance : false}
                                />
                              }
                              label={
                                <Typography
                                  variant="body2"
                                  fontWeight={r.status === 'PRESENT' ? 700 : 400}
                                  color={r.status === 'PRESENT' ? 'success.main' : 'text.primary'}
                                >
                                  Present
                                </Typography>
                              }
                            />
                            <FormControlLabel
                              value="ABSENT"
                              control={
                                <Radio
                                  size="small"
                                  color="error"
                                  disabled={dayStatus ? !dayStatus.canMarkAttendance : false}
                                />
                              }
                              label={
                                <Typography
                                  variant="body2"
                                  fontWeight={r.status === 'ABSENT' ? 700 : 400}
                                  color={r.status === 'ABSENT' ? 'error.main' : 'text.primary'}
                                >
                                  Absent
                                </Typography>
                              }
                            />
                            <FormControlLabel
                              value="LEAVE"
                              control={
                                <Radio
                                  size="small"
                                  color="warning"
                                  disabled={dayStatus ? !dayStatus.canMarkAttendance : false}
                                />
                              }
                              label={
                                <Typography
                                  variant="body2"
                                  fontWeight={r.status === 'LEAVE' ? 700 : 400}
                                  color={r.status === 'LEAVE' ? 'warning.main' : 'text.primary'}
                                >
                                  Leave
                                </Typography>
                              }
                            />
                          </RadioGroup>
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            placeholder="Remarks..."
                            value={r.remarks || ''}
                            onChange={(e) => handleRemarksChange(r.studentId, e.target.value)}
                            fullWidth
                            disabled={dayStatus ? !dayStatus.canMarkAttendance : false}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </>
      )}

      {/* Add Job Guarantee Student Modal */}
      <AddJobGuaranteeStudentModal
        open={addStudentModalOpen}
        onClose={() => setAddStudentModalOpen(false)}
        onStudentsAdded={() => {
          if (programType === 'JOB_GUARANTEE') {
            loadJobGuaranteeAttendance();
          }
        }}
      />

      {/* Holiday Manager Modal */}
      <HolidayManagerModal
        open={holidayModalOpen}
        onClose={() => setHolidayModalOpen(false)}
        onHolidaysChanged={() => {
          checkDayStatus(selectedDate, programType);
        }}
      />

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%', fontWeight: 600 }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};
