import React, { useEffect, useState } from 'react';
import {
  Box,
  Paper,
  Grid,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Chip,
  Stack,
  InputAdornment,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import ClearIcon from '@mui/icons-material/Clear';
import { ReportType, ReportFilter } from '../../types/report';
import { courseApi } from '../../api/courseApi';
import { batchApi } from '../../api/batchApi';
import { Course } from '../../types/course';
import { Batch } from '../../types/batch';

interface ReportFilterBarProps {
  reportType: ReportType;
  filter: ReportFilter;
  onFilterChange: (newFilter: ReportFilter) => void;
  onClearFilter: () => void;
  isLoading?: boolean;
}

export const ReportFilterBar: React.FC<ReportFilterBarProps> = ({
  reportType,
  filter,
  onFilterChange,
  onClearFilter,
  isLoading,
}) => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);

  // Local filter state for form editing before applying
  const [localFilter, setLocalFilter] = useState<ReportFilter>(filter);

  // Sync with prop changes
  useEffect(() => {
    setLocalFilter(filter);
  }, [filter]);

  // Load courses on mount
  useEffect(() => {
    courseApi.getActiveCourses().then((data) => setCourses(data || [])).catch(() => setCourses([]));
  }, []);

  // Load batches when course changes
  useEffect(() => {
    if (localFilter.courseId) {
      batchApi.getBatchesByCourse(localFilter.courseId).then((data) => setBatches(data || [])).catch(() => setBatches([]));
    } else {
      batchApi.getBatches({ size: 100 }).then((res: any) => setBatches(res?.data?.content || [])).catch(() => setBatches([]));
    }
  }, [localFilter.courseId]);

  // Determine visibility of filters based on reportType
  const isStudentReport = ['STUDENT_MASTER', 'COURSE_WISE_STUDENT', 'BATCH_WISE_STUDENT', 'JOB_GUARANTEE_STUDENT'].includes(reportType);
  const isDailyAttendance = reportType === 'DAILY_ATTENDANCE';
  const isLowAttendance = reportType === 'LOW_ATTENDANCE';
  const isFeeReport = ['FEE_SUMMARY', 'OUTSTANDING_FEES', 'OVERDUE_FEES'].includes(reportType);
  const isPaymentReport = reportType === 'PAYMENT_COLLECTION';
  const isSummaryReport = ['BATCH_SUMMARY', 'COURSE_SUMMARY'].includes(reportType);

  const handleApply = () => {
    onFilterChange({ ...localFilter, page: 0 });
  };

  const handleClear = () => {
    onClearFilter();
  };

  const setDatePreset = (preset: 'today' | 'this_month' | 'last_30_days') => {
    const now = new Date();
    let from = '';
    let to = now.toISOString().split('T')[0];

    if (preset === 'today') {
      from = to;
    } else if (preset === 'this_month') {
      from = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    } else if (preset === 'last_30_days') {
      const past = new Date();
      past.setDate(now.getDate() - 30);
      from = past.toISOString().split('T')[0];
    }

    const updated = { ...localFilter, fromDate: from, toDate: to, page: 0 };
    setLocalFilter(updated);
    onFilterChange(updated);
  };

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.5,
        mb: 3,
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
      }}
    >
      <Grid container spacing={2} alignItems="center">
        {/* Search Input - available for student, exam, attendance, fee, payment */}
        {!isSummaryReport && (
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              size="small"
              label="Search"
              placeholder="ID, Name, Phone, Email..."
              value={localFilter.search || ''}
              onChange={(e) => setLocalFilter({ ...localFilter, search: e.target.value })}
              onKeyDown={(e) => e.key === 'Enter' && handleApply()}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
        )}

        {/* Course Filter */}
        {reportType !== 'BATCH_WISE_STUDENT' && (
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Course</InputLabel>
              <Select
                value={localFilter.courseId || ''}
                label="Course"
                onChange={(e) => {
                  const val = e.target.value ? Number(e.target.value) : undefined;
                  setLocalFilter({ ...localFilter, courseId: val, batchId: undefined });
                }}
              >
                <MenuItem value="">
                  <em>All Courses</em>
                </MenuItem>
                {courses.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.courseName}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        )}

        {/* Batch Filter */}
        {reportType !== 'COURSE_SUMMARY' && (
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Batch</InputLabel>
              <Select
                value={localFilter.batchId || ''}
                label="Batch"
                onChange={(e) => {
                  const val = e.target.value ? Number(e.target.value) : undefined;
                  setLocalFilter({ ...localFilter, batchId: val });
                }}
              >
                <MenuItem value="">
                  <em>All Batches</em>
                </MenuItem>
                {batches.map((b) => (
                  <MenuItem key={b.id} value={b.id}>
                    Batch {b.batchNumber} {b.courseName ? `(${b.courseName})` : ''}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        )}

        {/* Student Status Filter */}
        {isStudentReport && (
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Status</InputLabel>
              <Select
                value={localFilter.studentStatus || ''}
                label="Status"
                onChange={(e) => setLocalFilter({ ...localFilter, studentStatus: e.target.value || undefined })}
              >
                <MenuItem value="">
                  <em>All Statuses</em>
                </MenuItem>
                <MenuItem value="ACTIVE">ACTIVE</MenuItem>
                <MenuItem value="INACTIVE">INACTIVE</MenuItem>
                <MenuItem value="COMPLETED">COMPLETED</MenuItem>
                <MenuItem value="DROPPED">DROPPED</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        )}

        {/* Job Guarantee Filter for Student Reports */}
        {(reportType === 'STUDENT_MASTER' || reportType === 'COURSE_WISE_STUDENT') && (
          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Job Guarantee</InputLabel>
              <Select
                value={localFilter.jobGuarantee !== undefined ? String(localFilter.jobGuarantee) : ''}
                label="Job Guarantee"
                onChange={(e) => {
                  const val = e.target.value === '' ? undefined : e.target.value === 'true';
                  setLocalFilter({ ...localFilter, jobGuarantee: val });
                }}
              >
                <MenuItem value="">
                  <em>All</em>
                </MenuItem>
                <MenuItem value="true">Enrolled (Yes)</MenuItem>
                <MenuItem value="false">Standard (No)</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        )}

        {/* Attendance Specific: Date */}
        {isDailyAttendance && (
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              size="small"
              type="date"
              label="Attendance Date"
              value={localFilter.attendanceDate || ''}
              onChange={(e) => setLocalFilter({ ...localFilter, attendanceDate: e.target.value })}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
        )}

        {/* Attendance Program: MAIN_COURSE vs JOB_GUARANTEE */}
        {isDailyAttendance && (
          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Program</InputLabel>
              <Select
                value={localFilter.programType || ''}
                label="Program"
                onChange={(e) => setLocalFilter({ ...localFilter, programType: e.target.value || undefined })}
              >
                <MenuItem value="">
                  <em>All Programs</em>
                </MenuItem>
                <MenuItem value="MAIN_COURSE">Main Course</MenuItem>
                <MenuItem value="JOB_GUARANTEE">Job Guarantee</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        )}

        {/* Monthly Attendance Period */}
        {reportType === 'MONTHLY_ATTENDANCE' && (
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              size="small"
              type="month"
              label="Select Month"
              value={localFilter.monthYear || ''}
              onChange={(e) => setLocalFilter({ ...localFilter, monthYear: e.target.value })}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
        )}

        {/* Low Attendance Threshold Selector */}
        {isLowAttendance && (
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Attendance Threshold</InputLabel>
              <Select
                value={localFilter.attendanceThreshold || 75}
                label="Attendance Threshold"
                onChange={(e) => setLocalFilter({ ...localFilter, attendanceThreshold: Number(e.target.value) })}
              >
                <MenuItem value={75}>Below 75% (Standard Warning)</MenuItem>
                <MenuItem value={70}>Below 70% (Critical)</MenuItem>
                <MenuItem value={60}>Below 60% (Severe)</MenuItem>
                <MenuItem value={50}>Below 50% (High Risk)</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        )}

        {/* Exam Result Outcome Filter */}
        {reportType === 'EXAM_RESULT' && (
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Result</InputLabel>
              <Select
                value={localFilter.examResult || ''}
                label="Result"
                onChange={(e) => setLocalFilter({ ...localFilter, examResult: e.target.value || undefined })}
              >
                <MenuItem value="">
                  <em>All Outcomes</em>
                </MenuItem>
                <MenuItem value="PASSED">PASSED</MenuItem>
                <MenuItem value="FAILED">FAILED</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        )}

        {/* Fee Status Filter */}
        {isFeeReport && (
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Fee Status</InputLabel>
              <Select
                value={localFilter.feeStatus || ''}
                label="Fee Status"
                onChange={(e) => setLocalFilter({ ...localFilter, feeStatus: e.target.value || undefined })}
              >
                <MenuItem value="">
                  <em>All Statuses</em>
                </MenuItem>
                <MenuItem value="PENDING">PENDING</MenuItem>
                <MenuItem value="PARTIALLY_PAID">PARTIALLY PAID</MenuItem>
                <MenuItem value="PAID">PAID</MenuItem>
                <MenuItem value="OVERDUE">OVERDUE</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        )}

        {/* Payment Method Filter */}
        {isPaymentReport && (
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Payment Method</InputLabel>
              <Select
                value={localFilter.paymentMethod || ''}
                label="Payment Method"
                onChange={(e) => setLocalFilter({ ...localFilter, paymentMethod: e.target.value || undefined })}
              >
                <MenuItem value="">
                  <em>All Methods</em>
                </MenuItem>
                <MenuItem value="CASH">CASH</MenuItem>
                <MenuItem value="UPI">UPI</MenuItem>
                <MenuItem value="BANK_TRANSFER">BANK TRANSFER</MenuItem>
                <MenuItem value="CARD">CARD</MenuItem>
                <MenuItem value="CHEQUE">CHEQUE</MenuItem>
                <MenuItem value="OTHER">OTHER</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        )}

        {/* Date Ranges for Payments, JG Attendance, Exam Reports */}
        {(isPaymentReport || reportType === 'JOB_GUARANTEE_ATTENDANCE' || reportType === 'EXAM_RESULT') && (
          <>
            <Grid item xs={12} sm={6} md={2.5}>
              <TextField
                fullWidth
                size="small"
                type="date"
                label="From Date"
                value={localFilter.fromDate || ''}
                onChange={(e) => setLocalFilter({ ...localFilter, fromDate: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={2.5}>
              <TextField
                fullWidth
                size="small"
                type="date"
                label="To Date"
                value={localFilter.toDate || ''}
                onChange={(e) => setLocalFilter({ ...localFilter, toDate: e.target.value })}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
          </>
        )}

        {/* Actions Bar */}
        <Grid item xs={12}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems="center" justifyContent="space-between">
            {/* Presets */}
            {isPaymentReport && (
              <Stack direction="row" spacing={1} flexWrap="wrap">
                <Chip label="Today" size="small" variant="outlined" onClick={() => setDatePreset('today')} clickable />
                <Chip label="This Month" size="small" variant="outlined" onClick={() => setDatePreset('this_month')} clickable />
                <Chip label="Last 30 Days" size="small" variant="outlined" onClick={() => setDatePreset('last_30_days')} clickable />
              </Stack>
            )}

            <Box sx={{ ml: 'auto', display: 'flex', flexWrap: 'wrap', gap: 1.5, width: { xs: '100%', sm: 'auto' } }}>
              <Button
                variant="outlined"
                color="secondary"
                size="medium"
                startIcon={<ClearIcon />}
                onClick={handleClear}
                sx={{ flexGrow: { xs: 1, sm: 0 }, whiteSpace: 'nowrap' }}
              >
                Clear Filters
              </Button>
              <Button
                variant="contained"
                color="primary"
                size="medium"
                startIcon={<FilterListIcon />}
                onClick={handleApply}
                disabled={isLoading}
                sx={{ flexGrow: { xs: 1, sm: 0 }, px: 3, fontWeight: 600, whiteSpace: 'nowrap' }}
              >
                Apply Filters
              </Button>
            </Box>
          </Stack>
        </Grid>
      </Grid>
    </Paper>
  );
};

export default ReportFilterBar;
