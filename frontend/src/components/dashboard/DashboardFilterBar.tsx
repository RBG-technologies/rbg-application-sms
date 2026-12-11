import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Grid,
  TextField,
  MenuItem,
  Button,
  Typography,
  Stack,
  Chip,
} from '@mui/material';
import FilterAltIcon from '@mui/icons-material/FilterAlt';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import { Course } from '../../types/course';
import { Batch } from '../../types/batch';
import { DashboardFilter } from '../../types/dashboard';
import { StudentStatus } from '../../types/student';

interface DashboardFilterBarProps {
  filter: DashboardFilter;
  onFilterChange: (newFilter: DashboardFilter) => void;
  onReset: () => void;
  courses: Course[];
  batches: Batch[];
  loading?: boolean;
}

export const DashboardFilterBar: React.FC<DashboardFilterBarProps> = ({
  filter,
  onFilterChange,
  onReset,
  courses,
  batches,
  loading = false,
}) => {
  const filteredBatches = filter.courseId
    ? batches.filter((b) => b.courseId === filter.courseId)
    : batches;

  const handleCourseChange = (courseIdStr: string) => {
    const courseId = courseIdStr ? parseInt(courseIdStr, 10) : undefined;
    onFilterChange({
      ...filter,
      courseId,
      batchId: undefined, // reset batch when course changes
    });
  };

  const handleBatchChange = (batchIdStr: string) => {
    const batchId = batchIdStr ? parseInt(batchIdStr, 10) : undefined;
    onFilterChange({
      ...filter,
      batchId,
    });
  };

  const handleStatusChange = (statusStr: string) => {
    onFilterChange({
      ...filter,
      studentStatus: statusStr ? (statusStr as StudentStatus) : undefined,
    });
  };

  const handleJgChange = (jgStr: string) => {
    let jobGuarantee: boolean | undefined = undefined;
    if (jgStr === 'YES') jobGuarantee = true;
    if (jgStr === 'NO') jobGuarantee = false;
    onFilterChange({
      ...filter,
      jobGuarantee,
    });
  };

  const handleDateChange = (field: 'fromDate' | 'toDate', val: string) => {
    onFilterChange({
      ...filter,
      [field]: val || undefined,
    });
  };

  const activeFiltersCount = [
    filter.courseId,
    filter.batchId,
    filter.studentStatus,
    filter.jobGuarantee !== undefined,
    filter.fromDate,
    filter.toDate,
  ].filter(Boolean).length;

  const selectedCourseName = courses.find((c) => c.id === filter.courseId)?.courseName;
  const selectedBatchNumber = batches.find((b) => b.id === filter.batchId)?.batchNumber;

  return (
    <Card sx={{ mb: 3, borderRadius: 3, border: '1px solid var(--rbg-border)', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} mb={2} spacing={1}>
          <Stack direction="row" spacing={1} alignItems="center">
            <FilterAltIcon color="primary" fontSize="small" />
            <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)">
              Operational Filters
            </Typography>
            {activeFiltersCount > 0 && (
              <Chip
                label={`${activeFiltersCount} active`}
                size="small"
                color="primary"
                sx={{ height: 20, fontSize: '0.7rem', fontWeight: 600 }}
              />
            )}
          </Stack>

          {activeFiltersCount > 0 && (
            <Button
              size="small"
              variant="outlined"
              color="secondary"
              startIcon={<RestartAltIcon />}
              onClick={onReset}
              sx={{ textTransform: 'none', borderRadius: 2 }}
            >
              Clear Filters
            </Button>
          )}
        </Stack>

        <Grid container spacing={2}>
          {/* Course Filter */}
          <Grid item xs={12} sm={6} md={4}>
            <TextField
              select
              fullWidth
              size="small"
              label="Course"
              value={filter.courseId ? filter.courseId.toString() : ''}
              onChange={(e) => handleCourseChange(e.target.value)}
              disabled={loading}
            >
              <MenuItem value="">All Courses</MenuItem>
              {courses.map((c) => (
                <MenuItem key={c.id} value={c.id.toString()}>
                  {c.courseName}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          {/* Batch Filter */}
          <Grid item xs={12} sm={6} md={4}>
            <TextField
              select
              fullWidth
              size="small"
              label="Batch"
              value={filter.batchId ? filter.batchId.toString() : ''}
              onChange={(e) => handleBatchChange(e.target.value)}
              disabled={loading}
            >
              <MenuItem value="">All Batches</MenuItem>
              {filteredBatches.map((b) => (
                <MenuItem key={b.id} value={b.id.toString()}>
                  Batch #{b.batchNumber} {b.batchName ? `(${b.batchName})` : ''}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          {/* Student Status */}
          <Grid item xs={12} sm={6} md={4}>
            <TextField
              select
              fullWidth
              size="small"
              label="Student Status"
              value={filter.studentStatus || ''}
              onChange={(e) => handleStatusChange(e.target.value)}
              disabled={loading}
            >
              <MenuItem value="">All Statuses</MenuItem>
              <MenuItem value="ACTIVE">ACTIVE</MenuItem>
              <MenuItem value="INACTIVE">INACTIVE</MenuItem>
              <MenuItem value="COMPLETED">COMPLETED</MenuItem>
              <MenuItem value="DROPPED">DROPPED</MenuItem>
              <MenuItem value="PLACED">PLACED</MenuItem>
            </TextField>
          </Grid>

          {/* Job Guarantee */}
          <Grid item xs={12} sm={6} md={4}>
            <TextField
              select
              fullWidth
              size="small"
              label="Job Guarantee"
              value={
                filter.jobGuarantee === true
                  ? 'YES'
                  : filter.jobGuarantee === false
                  ? 'NO'
                  : ''
              }
              onChange={(e) => handleJgChange(e.target.value)}
              disabled={loading}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="YES">Enrolled (Yes)</MenuItem>
              <MenuItem value="NO">Standard (No)</MenuItem>
            </TextField>
          </Grid>

          {/* From Date */}
          <Grid item xs={12} sm={6} md={4}>
            <TextField
              fullWidth
              size="small"
              type="date"
              label="From Date"
              InputLabelProps={{ shrink: true }}
              value={filter.fromDate || ''}
              onChange={(e) => handleDateChange('fromDate', e.target.value)}
              disabled={loading}
            />
          </Grid>

          {/* To Date */}
          <Grid item xs={12} sm={6} md={4}>
            <TextField
              fullWidth
              size="small"
              type="date"
              label="To Date"
              InputLabelProps={{ shrink: true }}
              value={filter.toDate || ''}
              onChange={(e) => handleDateChange('toDate', e.target.value)}
              disabled={loading}
            />
          </Grid>
        </Grid>

        {/* Filter status banner if filtered */}
        {(selectedCourseName || selectedBatchNumber) && (
          <Box sx={{ mt: 2, pt: 1.5, borderTop: '1px dashed var(--rbg-border)' }}>
            <Typography variant="caption" color="text.secondary" fontWeight={500}>
              Dashboard filtered by:{' '}
              <strong>
                {selectedCourseName || 'All Courses'}
                {selectedBatchNumber ? ` / Batch #${selectedBatchNumber}` : ''}
              </strong>
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  );
};
