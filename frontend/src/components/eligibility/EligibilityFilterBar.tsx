import React, { useEffect, useState } from 'react';
import {
  Paper,
  Grid,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  InputAdornment,
  Stack,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import ClearIcon from '@mui/icons-material/Clear';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import { BulkEligibilityFilter, EligibilityContext, EligibilityStatus } from '../../types/eligibility';
import { courseApi } from '../../api/courseApi';
import { batchApi } from '../../api/batchApi';
import { Course } from '../../types/course';
import { Batch } from '../../types/batch';

interface EligibilityFilterBarProps {
  filter: BulkEligibilityFilter;
  onFilterChange: (newFilter: BulkEligibilityFilter) => void;
  onClearFilter: () => void;
  onExportExcel: () => void;
  isLoading?: boolean;
  isExporting?: boolean;
}

export const EligibilityFilterBar: React.FC<EligibilityFilterBarProps> = ({
  filter,
  onFilterChange,
  onClearFilter,
  onExportExcel,
  isLoading = false,
  isExporting = false,
}) => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);

  // Local filter state
  const [localFilter, setLocalFilter] = useState<BulkEligibilityFilter>(filter);

  useEffect(() => {
    setLocalFilter(filter);
  }, [filter]);

  // Load courses
  useEffect(() => {
    courseApi.getActiveCourses()
      .then((data) => setCourses(data || []))
      .catch(() => setCourses([]));
  }, []);

  // Load batches based on course or all active batches
  useEffect(() => {
    if (localFilter.courseId) {
      batchApi.getBatchesByCourse(localFilter.courseId)
        .then((data) => setBatches(data || []))
        .catch(() => setBatches([]));
    } else {
      batchApi.getBatches({ size: 100 })
        .then((res) => {
          const content = res?.data?.content || [];
          setBatches(content);
        })
        .catch(() => setBatches([]));
    }
  }, [localFilter.courseId]);

  const handleApply = () => {
    onFilterChange({
      ...localFilter,
      page: 0,
    });
  };

  const handleReset = () => {
    const defaultFilter: BulkEligibilityFilter = {
      context: 'GENERAL',
      page: 0,
      size: 25,
      sortBy: 'studentCode',
      sortDir: 'asc',
    };
    setLocalFilter(defaultFilter);
    onClearFilter();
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
        {/* Context Selector */}
        <Grid item xs={12} sm={6} md={2.5}>
          <FormControl fullWidth size="small">
            <InputLabel id="eligibility-context-label">Evaluation Context</InputLabel>
            <Select
              labelId="eligibility-context-label"
              id="eligibility-context-select"
              value={localFilter.context || 'GENERAL'}
              label="Evaluation Context"
              onChange={(e) =>
                setLocalFilter((prev) => ({
                  ...prev,
                  context: e.target.value as EligibilityContext,
                }))
              }
            >
              <MenuItem value="GENERAL">General Program</MenuItem>
              <MenuItem value="JOB_GUARANTEE">Job Guarantee Program</MenuItem>
            </Select>
          </FormControl>
        </Grid>

        {/* Course Selector */}
        <Grid item xs={12} sm={6} md={2.5}>
          <FormControl fullWidth size="small">
            <InputLabel id="course-filter-label">Course</InputLabel>
            <Select
              labelId="course-filter-label"
              id="course-filter-select"
              value={localFilter.courseId || ''}
              label="Course"
              onChange={(e) => {
                const val = e.target.value ? Number(e.target.value) : undefined;
                setLocalFilter((prev) => ({
                  ...prev,
                  courseId: val,
                  batchId: undefined, // Reset batch when course changes
                }));
              }}
            >
              <MenuItem value="">All Courses</MenuItem>
              {courses.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.courseName}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>

        {/* Batch Selector */}
        <Grid item xs={12} sm={6} md={2.5}>
          <FormControl fullWidth size="small">
            <InputLabel id="batch-filter-label">Batch</InputLabel>
            <Select
              labelId="batch-filter-label"
              id="batch-filter-select"
              value={localFilter.batchId || ''}
              label="Batch"
              onChange={(e) => {
                const val = e.target.value ? Number(e.target.value) : undefined;
                setLocalFilter((prev) => ({ ...prev, batchId: val }));
              }}
            >
              <MenuItem value="">All Batches</MenuItem>
              {batches.map((b) => (
                <MenuItem key={b.id} value={b.id}>
                  {b.batchName} ({b.batchNumber})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>

        {/* Eligibility Result Filter */}
        <Grid item xs={12} sm={6} md={2}>
          <FormControl fullWidth size="small">
            <InputLabel id="overall-status-label">Eligibility Status</InputLabel>
            <Select
              labelId="overall-status-label"
              id="overall-status-select"
              value={localFilter.overallStatus || ''}
              label="Eligibility Status"
              onChange={(e) => {
                const val = e.target.value as EligibilityStatus | '';
                setLocalFilter((prev) => ({
                  ...prev,
                  overallStatus: val ? (val as EligibilityStatus) : undefined,
                }));
              }}
            >
              <MenuItem value="">All Results</MenuItem>
              <MenuItem value="ELIGIBLE">Eligible Only</MenuItem>
              <MenuItem value="NOT_ELIGIBLE">Not Eligible Only</MenuItem>
              <MenuItem value="NOT_EVALUATED">Not Evaluated Only</MenuItem>
            </Select>
          </FormControl>
        </Grid>

        {/* Student Status Filter */}
        <Grid item xs={12} sm={6} md={2.5}>
          <FormControl fullWidth size="small">
            <InputLabel id="student-status-label">Student Status</InputLabel>
            <Select
              labelId="student-status-label"
              id="student-status-select"
              value={localFilter.studentStatus || ''}
              label="Student Status"
              onChange={(e) => {
                const val = e.target.value;
                setLocalFilter((prev) => ({
                  ...prev,
                  studentStatus: val ? val : undefined,
                }));
              }}
            >
              <MenuItem value="">All Student Statuses</MenuItem>
              <MenuItem value="ACTIVE">ACTIVE</MenuItem>
              <MenuItem value="COMPLETED">COMPLETED</MenuItem>
              <MenuItem value="DROPPED">DROPPED</MenuItem>
              <MenuItem value="INACTIVE">INACTIVE</MenuItem>
            </Select>
          </FormControl>
        </Grid>

        {/* Search Input */}
        <Grid item xs={12} sm={12} md={5}>
          <TextField
            fullWidth
            size="small"
            placeholder="Search by Student ID, Name, Phone..."
            id="eligibility-search-input"
            value={localFilter.search || ''}
            onChange={(e) =>
              setLocalFilter((prev) => ({
                ...prev,
                search: e.target.value,
              }))
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleApply();
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
        </Grid>

        {/* Action Buttons */}
        <Grid item xs={12} sm={12} md={7}>
          <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap justifyContent={{ xs: 'flex-start', md: 'flex-end' }}>
            <Button
              variant="contained"
              color="primary"
              id="apply-eligibility-filters-btn"
              startIcon={<FilterListIcon />}
              onClick={handleApply}
              disabled={isLoading}
              sx={{ fontWeight: 600, whiteSpace: 'nowrap', flex: { xs: '1 1 auto', sm: 'initial' } }}
            >
              {isLoading ? 'Evaluating...' : 'Apply Filters'}
            </Button>

            <Button
              variant="outlined"
              color="inherit"
              id="clear-eligibility-filters-btn"
              startIcon={<ClearIcon />}
              onClick={handleReset}
              disabled={isLoading}
              sx={{ fontWeight: 600, whiteSpace: 'nowrap', flex: { xs: '1 1 auto', sm: 'initial' } }}
            >
              Reset
            </Button>

            <Button
              variant="outlined"
              color="success"
              id="export-eligibility-excel-btn"
              startIcon={<FileDownloadIcon />}
              onClick={onExportExcel}
              disabled={isLoading || isExporting}
              sx={{ fontWeight: 600, whiteSpace: 'nowrap', flex: { xs: '1 1 auto', sm: 'initial' } }}
            >
              {isExporting ? 'Exporting...' : 'Export Excel'}
            </Button>
          </Stack>
        </Grid>
      </Grid>
    </Paper>
  );
};

export default EligibilityFilterBar;
