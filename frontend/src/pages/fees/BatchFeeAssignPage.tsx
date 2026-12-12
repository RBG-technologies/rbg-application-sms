import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import GroupAddIcon from '@mui/icons-material/GroupAdd';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { useNavigate } from 'react-router-dom';
import { courseApi } from '../../api/courseApi';
import { batchApi } from '../../api/batchApi';
import { studentApi } from '../../api/studentApi';
import { feeApi } from '../../api/feeApi';
import { Course } from '../../types/course';
import { Batch } from '../../types/batch';
import { Student } from '../../types/student';
import { FeeType, BatchAssignFeeRequest } from '../../types/fee';

export const BatchFeeAssignPage: React.FC = () => {
  const navigate = useNavigate();

  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<number | ''>('');
  const [batchStudents, setBatchStudents] = useState<Student[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  // Form State
  const [feeType, setFeeType] = useState<FeeType>('COURSE_FEE');
  const [description, setDescription] = useState('');
  const [originalAmount, setOriginalAmount] = useState<number>(60000);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [dueDate, setDueDate] = useState<string>(
    new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );

  // Confirmation Modal
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successCount, setSuccessCount] = useState<number | null>(null);

  const selectedBatch = batches.find((b) => b.id === selectedBatchId);
  const finalAmount = Math.max(0, (originalAmount || 0) - (discountAmount || 0));

  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const [courseRes, batchRes] = await Promise.all([
          courseApi.getCourses({ active: true, size: 100 }),
          batchApi.getBatches({ size: 100 }),
        ]);
        setCourses(courseRes.data?.content || []);
        setBatches(batchRes.data?.content || []);
      } catch (err) {
        console.error('Failed to load batch metadata:', err);
      }
    };
    fetchMetadata();
  }, []);

  // Fetch students of selected batch
  useEffect(() => {
    if (!selectedBatchId) {
      setBatchStudents([]);
      return;
    }
    const loadStudents = async () => {
      try {
        setLoadingStudents(true);
        const res = await studentApi.getStudents({ batchId: Number(selectedBatchId), status: 'ACTIVE', size: 100 });
        setBatchStudents(res.data?.content || []);

        const batch = batches.find((b) => b.id === selectedBatchId);
        if (batch) {
          setDescription(`${batch.courseName || 'Course'} Training Fee - Batch #${batch.batchNumber}`);
          const course = courses.find((c) => c.id === batch.courseId);
          if (course?.fee) {
            setOriginalAmount(course.fee);
          }
        }
      } catch (err) {
        console.error('Failed to load batch students:', err);
      } finally {
        setLoadingStudents(false);
      }
    };
    loadStudents();
  }, [selectedBatchId, batches, courses]);

  const handleConfirmSubmit = async () => {
    if (!selectedBatchId) return;
    setError(null);
    try {
      setSubmitting(true);
      const payload: BatchAssignFeeRequest = {
        batchId: Number(selectedBatchId),
        feeType,
        description: description.trim() || undefined,
        originalAmount,
        discountAmount,
        dueDate: dueDate || undefined,
      };

      const result = await feeApi.batchAssignFee(payload);
      setSuccessCount(result.length);
      setConfirmOpen(false);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to assign batch fees');
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box sx={{ p: 3, maxWidth: 1000, mx: 'auto' }}>
      {/* Top Header */}
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 3 }}>
        <IconButton onClick={() => navigate('/fees')}>
          <ArrowBackIcon />
        </IconButton>
        <Box>
          <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)">
            Batch Fee Assignment
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Assign Course Fee or program fees to all enrolled active students of a batch in one transactional action
          </Typography>
        </Box>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {successCount !== null && (
        <Alert
          severity="success"
          icon={<CheckCircleIcon fontSize="inherit" />}
          sx={{ mb: 3 }}
          action={
            <Button color="inherit" size="small" onClick={() => navigate('/fees')}>
              View Fees List
            </Button>
          }
        >
          Successfully assigned fee records to {successCount} student(s) in Batch #{selectedBatch?.batchNumber}!
        </Alert>
      )}

      <Stack spacing={3}>
        {/* Step 1: Batch Selection */}
        <Paper sx={{ p: 3, borderRadius: 2.5 }}>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
            1. Select Batch
          </Typography>
          <Grid container spacing={2.5} alignItems="center">
            <Grid item xs={12} md={6}>
              <TextField
                select
                fullWidth
                label="Select Training Batch *"
                value={selectedBatchId}
                onChange={(e) => setSelectedBatchId(Number(e.target.value) || '')}
              >
                <MenuItem value="">Choose a Batch...</MenuItem>
                {batches.map((b) => (
                  <MenuItem key={b.id} value={b.id}>
                    {b.batchName} (#{b.batchNumber}) — {b.courseName}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            {selectedBatch && (
              <Grid item xs={12} md={6}>
                <Card sx={{ bgcolor: 'var(--rbg-bg-soft-green)', border: '1px solid #bbf7d0', borderRadius: 2 }}>
                  <CardContent sx={{ py: 1.5 }}>
                    <Typography variant="caption" color="text.secondary" fontWeight={700}>
                      BATCH SUMMARY
                    </Typography>
                    <Typography variant="subtitle1" fontWeight={700} color="#166534">
                      {selectedBatch.batchName} ({selectedBatch.courseName})
                    </Typography>
                    <Typography variant="body2" color="#15803d">
                      {batchStudents.length} Active Students ready for fee assignment
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            )}
          </Grid>
        </Paper>

        {/* Step 2: Fee Structure */}
        <Paper sx={{ p: 3, borderRadius: 2.5 }}>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
            2. Fee Amount & Details
          </Typography>
          <Grid container spacing={2.5}>
            <Grid item xs={12} sm={4}>
              <TextField
                select
                fullWidth
                label="Fee Type *"
                value={feeType}
                onChange={(e) => setFeeType(e.target.value as FeeType)}
              >
                <MenuItem value="COURSE_FEE">Main Course Fee</MenuItem>
                <MenuItem value="JOB_GUARANTEE_FEE">Job Guarantee Fee</MenuItem>
                <MenuItem value="OTHER_FEE">Other Fee</MenuItem>
              </TextField>
            </Grid>

            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                type="number"
                label="Original Fee Amount (₹) *"
                required
                value={originalAmount}
                onChange={(e) => setOriginalAmount(Math.max(0, Number(e.target.value) || 0))}
                InputProps={{
                  startAdornment: <Typography sx={{ mr: 1, color: 'text.secondary' }}>₹</Typography>,
                }}
              />
            </Grid>

            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                type="number"
                label="Discount Amount (₹)"
                value={discountAmount}
                onChange={(e) => setDiscountAmount(Math.max(0, Number(e.target.value) || 0))}
                InputProps={{
                  startAdornment: <Typography sx={{ mr: 1, color: 'text.secondary' }}>₹</Typography>,
                }}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                type="date"
                label="Due Date"
                InputLabelProps={{ shrink: true }}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </Grid>
          </Grid>
        </Paper>

        {/* Step 3: Students Preview */}
        {selectedBatchId && (
          <Paper sx={{ p: 3, borderRadius: 2.5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <Typography variant="h6" fontWeight={700}>
                3. Students in Batch ({batchStudents.length})
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Students who already have this fee will be safely skipped to avoid duplicates
              </Typography>
            </Stack>

            {loadingStudents ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <CircularProgress size={30} />
              </Box>
            ) : batchStudents.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                No active students currently enrolled in this batch.
              </Typography>
            ) : (
              <TableContainer sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2, maxHeight: 300 }}>
                <Table size="small" stickyHeader>
                  <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Student ID</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Full Name</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Phone</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Job Guarantee</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {batchStudents.map((s) => (
                      <TableRow key={s.id} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight={700} color="var(--rbg-text-accent)">
                            {s.studentCode}
                          </Typography>
                        </TableCell>
                        <TableCell>{s.fullName}</TableCell>
                        <TableCell>{s.phone}</TableCell>
                        <TableCell>{s.email}</TableCell>
                        <TableCell>
                          {s.jobGuarantee ? (
                            <Chip label="Enrolled" size="small" color="success" />
                          ) : (
                            <Chip label="Standard" size="small" variant="outlined" />
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Paper>
        )}

        {/* Action Buttons */}
        <Stack direction="row" justifyContent="flex-end" spacing={2}>
          <Button variant="outlined" onClick={() => navigate('/fees')} color="inherit">
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={!selectedBatchId || batchStudents.length === 0}
            startIcon={<GroupAddIcon />}
            onClick={() => setConfirmOpen(true)}
            sx={{ bgcolor: '#1e40af', px: 4, py: 1.2, fontWeight: 700 }}
          >
            Assign Fee to {batchStudents.length} Students
          </Button>
        </Stack>
      </Stack>

      {/* Confirmation Dialog */}
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Confirm Batch Fee Assignment</DialogTitle>
        <Divider />
        <DialogContent sx={{ py: 2.5 }}>
          <Typography variant="body1" paragraph>
            You are about to assign <strong>{feeType}</strong> of <strong>₹{finalAmount.toLocaleString('en-IN')}</strong> to all{' '}
            <strong>{batchStudents.length} students</strong> in <strong>{selectedBatch?.batchName}</strong>.
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Existing fees for students who already have this fee will be skipped without duplication. This action is auditable.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setConfirmOpen(false)} color="inherit">
            Back
          </Button>
          <Button
            variant="contained"
            disabled={submitting}
            onClick={handleConfirmSubmit}
            sx={{ bgcolor: '#1e40af', fontWeight: 700 }}
          >
            {submitting ? 'Assigning...' : 'Yes, Assign Fees'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default BatchFeeAssignPage;
