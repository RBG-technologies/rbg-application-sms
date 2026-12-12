import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
  Alert,
  Autocomplete,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import CalculateIcon from '@mui/icons-material/Calculate';
import SaveIcon from '@mui/icons-material/Save';
import { useNavigate } from 'react-router-dom';
import { studentApi } from '../../api/studentApi';
import { courseApi } from '../../api/courseApi';
import { batchApi } from '../../api/batchApi';
import { feeApi } from '../../api/feeApi';
import { Student } from '../../types/student';
import { Course } from '../../types/course';
import { Batch } from '../../types/batch';
import { FeeType, CreateInstallmentItem, CreateStudentFeeRequest } from '../../types/fee';

export const CreateFeePage: React.FC = () => {
  const navigate = useNavigate();

  // Reference Data
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  // Form State
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [feeType, setFeeType] = useState<FeeType>('COURSE_FEE');
  const [courseId, setCourseId] = useState<number | ''>('');
  const [batchId, setBatchId] = useState<number | ''>('');
  const [description, setDescription] = useState('');
  const [originalAmount, setOriginalAmount] = useState<number>(60000);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [dueDate, setDueDate] = useState<string>(
    new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );

  // Installment Schedule State
  const [hasInstallments] = useState(true);
  const [installmentCount, setInstallmentCount] = useState<number>(3);
  const [installments, setInstallments] = useState<CreateInstallmentItem[]>([
    {
      installmentNumber: 1,
      dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      amount: 20000,
    },
    {
      installmentNumber: 2,
      dueDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      amount: 20000,
    },
    {
      installmentNumber: 3,
      dueDate: new Date(Date.now() + 75 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      amount: 20000,
    },
  ]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Calculations
  const finalAmount = Math.max(0, (originalAmount || 0) - (discountAmount || 0));
  const installmentTotal = installments.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  const installmentDiff = Math.round((finalAmount - installmentTotal) * 100) / 100;

  // Load Students and Metadata
  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        setLoadingStudents(true);
        const [studentRes, courseRes, batchRes] = await Promise.all([
          studentApi.getStudents({ size: 200, status: 'ACTIVE' }),
          courseApi.getCourses({ active: true, size: 100 }),
          batchApi.getBatches({ size: 100 }),
        ]);
        setStudents(studentRes.data?.content || []);
        setCourses(courseRes.data?.content || []);
        setBatches(batchRes.data?.content || []);
      } catch (err) {
        console.error('Failed to load students / metadata:', err);
      } finally {
        setLoadingStudents(false);
      }
    };
    fetchMetadata();
  }, []);

  // Update defaults when student changes
  const handleStudentChange = (_: any, student: Student | null) => {
    setSelectedStudent(student);
    if (student) {
      if (student.batchId) {
        setBatchId(student.batchId);
        const batch = batches.find((b) => b.id === student.batchId);
        if (batch?.courseId) {
          setCourseId(batch.courseId);
          const course = courses.find((c) => c.id === batch.courseId);
          if (course?.fee && feeType === 'COURSE_FEE') {
            setOriginalAmount(course.fee);
          }
        }
      }
      if (feeType === 'COURSE_FEE') {
        setDescription(`${student.courseName || 'Main Course'} Training Fee`);
      } else if (feeType === 'JOB_GUARANTEE_FEE') {
        setDescription('Job Guarantee Program Enrollment Fee');
        setOriginalAmount(10000);
      }
    }
  };

  // Generate Schedule helper
  const handleAutoGenerateSchedule = () => {
    if (installmentCount <= 0) return;
    const baseAmount = Math.floor(finalAmount / installmentCount);
    const remainder = finalAmount - baseAmount * (installmentCount - 1);

    const generated: CreateInstallmentItem[] = [];
    for (let i = 1; i <= installmentCount; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i * 30);
      generated.push({
        installmentNumber: i,
        dueDate: d.toISOString().split('T')[0],
        amount: i === installmentCount ? remainder : baseAmount,
      });
    }
    setInstallments(generated);
  };

  const handleInstallmentChange = (index: number, field: keyof CreateInstallmentItem, value: any) => {
    const updated = [...installments];
    updated[index] = {
      ...updated[index],
      [field]: field === 'amount' ? Number(value) || 0 : value,
    };
    setInstallments(updated);
  };

  const handleAddInstallmentRow = () => {
    const nextNum = installments.length + 1;
    const d = new Date();
    d.setDate(d.getDate() + nextNum * 30);
    setInstallments([
      ...installments,
      {
        installmentNumber: nextNum,
        dueDate: d.toISOString().split('T')[0],
        amount: Math.max(0, installmentDiff),
      },
    ]);
  };

  const handleRemoveInstallmentRow = (index: number) => {
    const filtered = installments.filter((_, i) => i !== index);
    const reindexed = filtered.map((item, i) => ({
      ...item,
      installmentNumber: i + 1,
    }));
    setInstallments(reindexed);
  };

  // Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedStudent) {
      setError('Please select a student.');
      return;
    }

    if (originalAmount <= 0) {
      setError('Original fee amount must be greater than 0.');
      return;
    }

    if (discountAmount > originalAmount) {
      setError('Discount amount cannot exceed the original fee amount.');
      return;
    }

    if (hasInstallments && installments.length > 0) {
      if (Math.abs(installmentDiff) > 0.01) {
        setError(
          `The sum of installments (₹${installmentTotal.toLocaleString('en-IN')}) must exactly match the final fee (₹${finalAmount.toLocaleString('en-IN')}). Difference: ₹${installmentDiff.toLocaleString('en-IN')}`
        );
        return;
      }
    }

    try {
      setSaving(true);
      const payload: CreateStudentFeeRequest = {
        studentId: selectedStudent.id,
        courseId: courseId ? Number(courseId) : undefined,
        batchId: batchId ? Number(batchId) : undefined,
        feeType,
        description: description.trim() || undefined,
        originalAmount,
        discountAmount,
        dueDate: dueDate || undefined,
        installments: hasInstallments && installments.length > 0 ? installments : undefined,
      };

      const res = await feeApi.createFee(payload);
      if (res.id) {
        navigate(`/fees/${res.id}`);
      } else {
        navigate('/fees');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create student fee record');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box sx={{ p: 3, maxWidth: 1000, mx: 'auto' }}>
      {/* Top Navigation */}
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 3 }}>
        <IconButton onClick={() => navigate('/fees')}>
          <ArrowBackIcon />
        </IconButton>
        <Box>
          <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)">
            Create Student Fee
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Assign Course Fee, Job Guarantee Fee, or custom installment plan to a student
          </Typography>
        </Box>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <form onSubmit={handleSubmit}>
        <Stack spacing={3}>
          {/* Card 1: Student & Fee Classification */}
          <Paper sx={{ p: 3, borderRadius: 2.5 }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
              1. Student & Fee Type
            </Typography>
            <Grid container spacing={2.5}>
              <Grid item xs={12} md={6}>
                <Autocomplete
                  options={students}
                  loading={loadingStudents}
                  getOptionLabel={(opt) => `${opt.studentCode} — ${opt.fullName} (${opt.batchNumber ? `Batch #${opt.batchNumber}` : 'No Batch'})`}
                  value={selectedStudent}
                  onChange={handleStudentChange}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Select Student *"
                      placeholder="Type name, student ID, or phone..."
                      required
                    />
                  )}
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  select
                  fullWidth
                  label="Fee Type *"
                  value={feeType}
                  onChange={(e) => {
                    const newType = e.target.value as FeeType;
                    setFeeType(newType);
                    if (newType === 'JOB_GUARANTEE_FEE') {
                      setDescription('Job Guarantee Program Enrollment Fee');
                      setOriginalAmount(10000);
                      setDiscountAmount(0);
                    } else if (newType === 'COURSE_FEE') {
                      setDescription(selectedStudent?.courseName ? `${selectedStudent.courseName} Training Fee` : 'Course Fee');
                    }
                  }}
                >
                  <MenuItem value="COURSE_FEE">Main Course Fee</MenuItem>
                  <MenuItem value="JOB_GUARANTEE_FEE">Job Guarantee Program Fee</MenuItem>
                  <MenuItem value="OTHER_FEE">Other Fee (Certification, Materials, Exam)</MenuItem>
                </TextField>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  select
                  fullWidth
                  label="Associated Course"
                  value={courseId}
                  onChange={(e) => setCourseId(Number(e.target.value) || '')}
                  helperText="Defaults to student's registered course"
                >
                  <MenuItem value="">None</MenuItem>
                  {courses.map((c) => (
                    <MenuItem key={c.id} value={c.id}>
                      {c.courseName}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  select
                  fullWidth
                  label="Associated Batch"
                  value={batchId}
                  onChange={(e) => setBatchId(Number(e.target.value) || '')}
                  helperText="Defaults to student's enrolled batch"
                >
                  <MenuItem value="">None</MenuItem>
                  {batches.map((b) => (
                    <MenuItem key={b.id} value={b.id}>
                      {b.batchName} (#{b.batchNumber})
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Fee Description"
                  placeholder="e.g. QA Automation Course Fee - 4 Months Training"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </Grid>
            </Grid>
          </Paper>

          {/* Card 2: Financial Amounts & Discount Calculation */}
          <Paper sx={{ p: 3, borderRadius: 2.5 }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
              2. Fee Calculation & Due Date
            </Typography>
            <Grid container spacing={2.5}>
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
                  helperText={
                    discountAmount > originalAmount ? (
                      <span style={{ color: '#dc2626' }}>Cannot exceed original fee</span>
                    ) : discountAmount > 0 ? (
                      `${Math.round((discountAmount / (originalAmount || 1)) * 100)}% discount applied`
                    ) : (
                      'Optional discount'
                    )
                  }
                />
              </Grid>

              <Grid item xs={12} sm={4}>
                <Card sx={{ bgcolor: 'var(--rbg-bg-soft-blue)', border: '1px solid #bfdbfe', borderRadius: 2 }}>
                  <CardContent sx={{ py: 1.5 }}>
                    <Typography variant="caption" color="text.secondary" fontWeight={700}>
                      FINAL PAYABLE AMOUNT
                    </Typography>
                    <Typography variant="h5" fontWeight={800} color="var(--rbg-text-accent)">
                      ₹{finalAmount.toLocaleString('en-IN')}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  type="date"
                  label="Final Due Date"
                  InputLabelProps={{ shrink: true }}
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  helperText="Date by which entire fee balance should be cleared"
                />
              </Grid>
            </Grid>
          </Paper>

          {/* Card 3: Installments Schedule */}
          <Paper sx={{ p: 3, borderRadius: 2.5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <Box>
                <Typography variant="h6" fontWeight={700}>
                  3. Installment Plan Schedule
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Divide the ₹{finalAmount.toLocaleString('en-IN')} final payable into structured installment dates
                </Typography>
              </Box>

              <Stack direction="row" spacing={1} alignItems="center">
                <TextField
                  select
                  size="small"
                  label="Installments"
                  value={installmentCount}
                  onChange={(e) => setInstallmentCount(Number(e.target.value))}
                  sx={{ width: 130 }}
                >
                  <MenuItem value={1}>1 (Full)</MenuItem>
                  <MenuItem value={2}>2 Parts</MenuItem>
                  <MenuItem value={3}>3 Parts</MenuItem>
                  <MenuItem value={4}>4 Parts</MenuItem>
                  <MenuItem value={5}>5 Parts</MenuItem>
                  <MenuItem value={6}>6 Parts</MenuItem>
                </TextField>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<CalculateIcon />}
                  onClick={handleAutoGenerateSchedule}
                  sx={{ textTransform: 'none' }}
                >
                  Auto Split
                </Button>
              </Stack>
            </Stack>

            <TableContainer sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2, mb: 2 }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, width: 80 }}>#</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Due Date *</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Amount (₹) *</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 700, width: 60 }}>
                      Action
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {installments.map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>
                          Installment #{item.installmentNumber}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <TextField
                          type="date"
                          size="small"
                          fullWidth
                          value={item.dueDate}
                          onChange={(e) => handleInstallmentChange(idx, 'dueDate', e.target.value)}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          type="number"
                          size="small"
                          fullWidth
                          value={item.amount}
                          onChange={(e) => handleInstallmentChange(idx, 'amount', e.target.value)}
                          InputProps={{
                            startAdornment: <Typography sx={{ mr: 0.5, color: 'text.secondary' }}>₹</Typography>,
                          }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <IconButton
                          size="small"
                          color="error"
                          disabled={installments.length <= 1}
                          onClick={() => handleRemoveInstallmentRow(idx)}
                        >
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Button
                variant="text"
                size="small"
                startIcon={<AddCircleOutlineIcon />}
                onClick={handleAddInstallmentRow}
                sx={{ textTransform: 'none' }}
              >
                Add Installment Row
              </Button>

              <Box sx={{ textAlign: 'right' }}>
                <Typography variant="body2" color={installmentDiff === 0 ? '#16a34a' : '#dc2626'} fontWeight={700}>
                  Total Scheduled: ₹{installmentTotal.toLocaleString('en-IN')} / ₹{finalAmount.toLocaleString('en-IN')}
                </Typography>
                {installmentDiff !== 0 && (
                  <Typography variant="caption" color="error">
                    {installmentDiff > 0
                      ? `₹${installmentDiff.toLocaleString('en-IN')} remaining to allocate`
                      : `₹${Math.abs(installmentDiff).toLocaleString('en-IN')} scheduled over final amount`}
                  </Typography>
                )}
              </Box>
            </Stack>
          </Paper>

          {/* Action Buttons */}
          <Stack direction="row" justifyContent="flex-end" spacing={2}>
            <Button variant="outlined" onClick={() => navigate('/fees')} color="inherit">
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={saving}
              startIcon={saving ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
              sx={{ bgcolor: '#1e40af', px: 4, py: 1.2, fontWeight: 700 }}
            >
              {saving ? 'Creating Fee...' : 'Create & Save Fee'}
            </Button>
          </Stack>
        </Stack>
      </form>
    </Box>
  );
};

export default CreateFeePage;
