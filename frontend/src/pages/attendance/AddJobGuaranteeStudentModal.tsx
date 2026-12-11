import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Checkbox,
  Chip,
  Box,
  Stack,
  InputAdornment,
  CircularProgress,
  Alert
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import { jobGuaranteeApi } from '../../api/jobGuaranteeApi';
import { JobGuaranteeCandidateDto } from '../../types/jobGuarantee';

interface AddJobGuaranteeStudentModalProps {
  open: boolean;
  onClose: () => void;
  onStudentsAdded: () => void;
}

export const AddJobGuaranteeStudentModal: React.FC<AddJobGuaranteeStudentModalProps> = ({
  open,
  onClose,
  onStudentsAdded
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [candidates, setCandidates] = useState<JobGuaranteeCandidateDto[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [enrollmentDate, setEnrollmentDate] = useState(new Date().toISOString().split('T')[0]);

  const fetchCandidates = async (search: string) => {
    try {
      setLoading(true);
      setError(null);
      const data = await jobGuaranteeApi.searchCandidates(search);
      setCandidates(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to search students');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      setSelectedIds([]);
      setError(null);
      setSuccessMsg(null);
      fetchCandidates(searchTerm);
    }
  }, [open]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCandidates(searchTerm);
  };

  const handleToggleSelect = (studentId: number) => {
    if (selectedIds.includes(studentId)) {
      setSelectedIds(selectedIds.filter((id) => id !== studentId));
    } else {
      setSelectedIds([...selectedIds, studentId]);
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      const eligible = candidates.filter((c) => !c.isAlreadyEnrolled).map((c) => c.studentId);
      setSelectedIds(eligible);
    } else {
      setSelectedIds([]);
    }
  };

  const handleAddSelected = async () => {
    if (selectedIds.length === 0) return;
    try {
      setSubmitting(true);
      setError(null);
      await jobGuaranteeApi.enrollStudents({
        studentIds: selectedIds,
        enrollmentDate: enrollmentDate,
        startDate: enrollmentDate,
        remarks: 'Enrolled via Attendance Management'
      });
      setSuccessMsg(`Successfully enrolled ${selectedIds.length} student(s) into Job Guarantee!`);
      setTimeout(() => {
        onStudentsAdded();
        onClose();
      }, 1000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to enroll students');
    } finally {
      setSubmitting(false);
    }
  };

  const eligibleCount = candidates.filter((c) => !c.isAlreadyEnrolled).length;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, bgcolor: 'var(--rbg-bg-subtle)', borderBottom: '1px solid var(--rbg-border)' }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <PersonAddIcon color="primary" />
          <span>Add Students to Job Guarantee Program</span>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ pt: 3, pb: 2 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {successMsg && (
          <Alert severity="success" sx={{ mb: 2 }}>
            {successMsg}
          </Alert>
        )}

        <Typography variant="body2" color="text.secondary" mb={2}>
          Search existing students by <strong>Student ID, Name, Batch Number, Course, or Phone</strong>.
          Enrolling does not change their main course, batch, or RBG student ID.
        </Typography>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} mb={3} component="form" onSubmit={handleSearchSubmit}>
          <TextField
            fullWidth
            size="small"
            placeholder="Search by ID (e.g. RBG760001), Name, Batch, Course, Phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" />
                </InputAdornment>
              )
            }}
          />
          <TextField
            size="small"
            type="date"
            label="Enrollment Date"
            value={enrollmentDate}
            onChange={(e) => setEnrollmentDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 170 }}
          />
          <Button type="submit" variant="outlined" sx={{ textTransform: 'none', px: 3 }}>
            Search
          </Button>
        </Stack>

        <TableContainer sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2, maxHeight: 380 }}>
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: 'var(--rbg-bg-muted)' }}>
                <TableCell padding="checkbox">
                  <Checkbox
                    size="small"
                    indeterminate={selectedIds.length > 0 && selectedIds.length < eligibleCount}
                    checked={eligibleCount > 0 && selectedIds.length === eligibleCount}
                    onChange={handleSelectAll}
                    disabled={eligibleCount === 0}
                  />
                </TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Student ID</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Student Name</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Main Course</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Batch</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Phone</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Job Guarantee Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <CircularProgress size={28} />
                  </TableCell>
                </TableRow>
              ) : candidates.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                    No matching students found.
                  </TableCell>
                </TableRow>
              ) : (
                candidates.map((c) => {
                  const isSelected = selectedIds.includes(c.studentId);
                  const isEnrolled = c.isAlreadyEnrolled;
                  return (
                    <TableRow
                      key={c.studentId}
                      hover
                      sx={{ bgcolor: isSelected ? '#f0fdf4' : undefined }}
                    >
                      <TableCell padding="checkbox">
                        <Checkbox
                          size="small"
                          checked={isSelected}
                          disabled={isEnrolled}
                          onChange={() => handleToggleSelect(c.studentId)}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={c.studentCode}
                          size="small"
                          sx={{ bgcolor: '#1e3a8a', color: '#fff', fontWeight: 700, fontSize: '0.75rem' }}
                        />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{c.studentName}</TableCell>
                      <TableCell>{c.courseName}</TableCell>
                      <TableCell>
                        <Chip label={`Batch ${c.batchNumber}`} size="small" variant="outlined" />
                      </TableCell>
                      <TableCell>{c.phone}</TableCell>
                      <TableCell>
                        {isEnrolled ? (
                          <Chip
                            label="Already Enrolled"
                            color="success"
                            size="small"
                            variant="filled"
                            sx={{ fontWeight: 600, fontSize: '0.75rem' }}
                          />
                        ) : (
                          <Chip
                            label="Not Enrolled"
                            size="small"
                            variant="outlined"
                            sx={{ color: 'text.secondary', fontSize: '0.75rem' }}
                          />
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            Selected <strong>{selectedIds.length}</strong> student(s) to enroll
          </Typography>
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5, bgcolor: 'var(--rbg-bg-subtle)', borderTop: '1px solid var(--rbg-border)' }}>
        <Button onClick={onClose} color="inherit" sx={{ textTransform: 'none' }}>
          Cancel
        </Button>
        <Button
          onClick={handleAddSelected}
          variant="contained"
          disabled={selectedIds.length === 0 || submitting}
          startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : <PersonAddIcon />}
          sx={{ bgcolor: '#1e40af', textTransform: 'none', fontWeight: 600 }}
        >
          Add Selected Students ({selectedIds.length})
        </Button>
      </DialogActions>
    </Dialog>
  );
};
