import React, { useEffect, useState, useCallback } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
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
  Tooltip,
  Typography,
  Alert,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import GroupAddIcon from '@mui/icons-material/GroupAdd';
import VisibilityIcon from '@mui/icons-material/Visibility';
import PaymentIcon from '@mui/icons-material/Payment';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import { useNavigate } from 'react-router-dom';
import { feeApi, FeeSearchParams } from '../../api/feeApi';
import { courseApi } from '../../api/courseApi';
import { batchApi } from '../../api/batchApi';
import { StudentFee, SystemFeeDashboard, FeeType, FeeStatus } from '../../types/fee';
import { Course } from '../../types/course';
import { Batch } from '../../types/batch';
import { useAuth } from '../../context/AuthContext';

export const FeeListPage: React.FC = () => {
  const navigate = useNavigate();
  const { hasPermission } = useAuth();

  const [fees, setFees] = useState<StudentFee[]>([]);
  const [dashboard, setDashboard] = useState<SystemFeeDashboard | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);

  const [loading, setLoading] = useState(true);
  const [totalElements, setTotalElements] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [selectedBatch, setSelectedBatch] = useState<string>('');
  const [selectedType, setSelectedType] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  // Fetch Summary Dashboard
  const loadDashboard = useCallback(async () => {
    try {
      const data = await feeApi.getSystemDashboard();
      setDashboard(data);
    } catch (err: any) {
      console.error('Failed to load fee dashboard:', err);
    }
  }, []);

  // Fetch Metadata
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
        console.error('Failed to load courses or batches:', err);
      }
    };
    fetchMetadata();
    loadDashboard();
  }, [loadDashboard]);

  // Fetch Fees with Filters
  const loadFees = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params: FeeSearchParams = {
        page,
        size: pageSize,
        search: searchTerm.trim() || undefined,
        courseId: selectedCourse ? Number(selectedCourse) : undefined,
        batchId: selectedBatch ? Number(selectedBatch) : undefined,
        feeType: selectedType ? (selectedType as FeeType) : undefined,
        status: selectedStatus ? (selectedStatus as FeeStatus) : undefined,
        sortBy: 'id',
        sortDir: 'desc',
      };
      const res = await feeApi.getFees(params);
      if (res.success && res.data) {
        setFees(res.data.content || []);
        setTotalElements(res.data.totalElements || 0);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load student fees');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, searchTerm, selectedCourse, selectedBatch, selectedType, selectedStatus]);

  useEffect(() => {
    loadFees();
  }, [loadFees]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    loadFees();
  };

  const getStatusChip = (status: FeeStatus) => {
    switch (status) {
      case 'PAID':
        return <Chip label="PAID" size="small" color="success" sx={{ fontWeight: 700 }} />;
      case 'PARTIALLY_PAID':
        return <Chip label="PARTIALLY PAID" size="small" color="info" sx={{ fontWeight: 700 }} />;
      case 'PENDING':
        return <Chip label="PENDING" size="small" color="warning" sx={{ fontWeight: 700 }} />;
      case 'OVERDUE':
        return <Chip label="OVERDUE" size="small" color="error" sx={{ fontWeight: 700 }} />;
      case 'WAIVED':
        return <Chip label="WAIVED" size="small" sx={{ bgcolor: '#e2e8f0', color: 'var(--rbg-text-muted)', fontWeight: 700 }} />;
      case 'CANCELLED':
        return <Chip label="CANCELLED" size="small" sx={{ bgcolor: '#cbd5e1', color: '#64748b', fontWeight: 700 }} />;
      default:
        return <Chip label={status} size="small" />;
    }
  };

  const formatCurrency = (amt: number | undefined | null) => {
    if (amt == null) return '₹0';
    return `₹${Number(amt).toLocaleString('en-IN')}`;
  };

  return (
    <Box sx={{ p: { xs: 0, md: 1 } }}>
      {/* Header */}
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={2} sx={{ mb: 3 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)">
            Fees & Payments
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage course fees, installments, payment receipts, and institutional financial summaries
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
          {hasPermission('PAYMENT_VIEW') && (
            <Button
              variant="outlined"
              startIcon={<ReceiptLongIcon />}
              onClick={() => navigate('/payments')}
              sx={{ textTransform: 'none', fontWeight: 600 }}
            >
              All Payments
            </Button>
          )}
          {hasPermission('FEE_CREATE') && (
            <>
              <Button
                variant="outlined"
                color="secondary"
                startIcon={<GroupAddIcon />}
                onClick={() => navigate('/fees/batch-assign')}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Batch Assign
              </Button>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => navigate('/fees/create')}
                sx={{ bgcolor: '#1e40af', textTransform: 'none', fontWeight: 600, '&:hover': { bgcolor: '#1e3a8a' } }}
              >
                Create Fee
              </Button>
            </>
          )}
        </Stack>
      </Stack>

      {/* Metrics Banner */}
      {dashboard && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 2.5, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', borderLeft: '5px solid #2563eb' }}>
              <CardContent sx={{ p: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={700}>
                      TOTAL FEES RECEIVABLE
                    </Typography>
                    <Typography variant="h5" fontWeight={800} color="var(--rbg-text-heading)" sx={{ mt: 0.5 }}>
                      {formatCurrency(dashboard.totalFees)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {dashboard.totalStudentsWithFees} students enrolled
                    </Typography>
                  </Box>
                  <AccountBalanceWalletIcon sx={{ fontSize: 40, color: '#93c5fd' }} />
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 2.5, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', borderLeft: '5px solid #16a34a' }}>
              <CardContent sx={{ p: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={700}>
                      TOTAL COLLECTED
                    </Typography>
                    <Typography variant="h5" fontWeight={800} color="#16a34a" sx={{ mt: 0.5 }}>
                      {formatCurrency(dashboard.totalCollected)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {dashboard.fullyPaidStudentsCount} students fully paid
                    </Typography>
                  </Box>
                  <CheckCircleOutlineIcon sx={{ fontSize: 40, color: '#86efac' }} />
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 2.5, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', borderLeft: '5px solid #eab308' }}>
              <CardContent sx={{ p: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={700}>
                      OUTSTANDING BALANCE
                    </Typography>
                    <Typography variant="h5" fontWeight={800} color="#ca8a04" sx={{ mt: 0.5 }}>
                      {formatCurrency(dashboard.totalOutstanding)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {dashboard.partiallyPaidStudentsCount} partially paid, {dashboard.unpaidStudentsCount} unpaid
                    </Typography>
                  </Box>
                  <PendingActionsIcon sx={{ fontSize: 40, color: '#fde047' }} />
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 2.5, boxShadow: '0 4px 12px rgba(0,0,0,0.05)', borderLeft: '5px solid #dc2626' }}>
              <CardContent sx={{ p: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Box>
                    <Typography variant="caption" color="text.secondary" fontWeight={700}>
                      OVERDUE BALANCE
                    </Typography>
                    <Typography variant="h5" fontWeight={800} color="#dc2626" sx={{ mt: 0.5 }}>
                      {formatCurrency(dashboard.totalOverdue)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Requires immediate follow-up
                    </Typography>
                  </Box>
                  <WarningAmberIcon sx={{ fontSize: 40, color: '#fca5a5' }} />
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Filters Bar */}
      <Paper sx={{ p: 2.5, mb: 3, borderRadius: 2.5 }}>
        <form onSubmit={handleSearchSubmit}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={3.5}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search by student ID, name, or phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: 'text.secondary' }} />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>

            <Grid item xs={12} sm={6} md={2}>
              <TextField
                select
                fullWidth
                size="small"
                label="Course"
                value={selectedCourse}
                onChange={(e) => {
                  setSelectedCourse(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="">All Courses</MenuItem>
                {courses.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.courseName}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6} md={2}>
              <TextField
                select
                fullWidth
                size="small"
                label="Batch"
                value={selectedBatch}
                onChange={(e) => {
                  setSelectedBatch(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="">All Batches</MenuItem>
                {batches.map((b) => (
                  <MenuItem key={b.id} value={b.id}>
                    {b.batchName} (#{b.batchNumber})
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6} md={2}>
              <TextField
                select
                fullWidth
                size="small"
                label="Fee Type"
                value={selectedType}
                onChange={(e) => {
                  setSelectedType(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="">All Types</MenuItem>
                <MenuItem value="COURSE_FEE">Course Fee</MenuItem>
                <MenuItem value="JOB_GUARANTEE_FEE">Job Guarantee Fee</MenuItem>
                <MenuItem value="OTHER_FEE">Other Fee</MenuItem>
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6} md={1.5}>
              <TextField
                select
                fullWidth
                size="small"
                label="Status"
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="">All Statuses</MenuItem>
                <MenuItem value="PAID">Paid</MenuItem>
                <MenuItem value="PARTIALLY_PAID">Partially Paid</MenuItem>
                <MenuItem value="PENDING">Pending</MenuItem>
                <MenuItem value="OVERDUE">Overdue</MenuItem>
                <MenuItem value="WAIVED">Waived</MenuItem>
                <MenuItem value="CANCELLED">Cancelled</MenuItem>
              </TextField>
            </Grid>

            <Grid item xs={12} md={1}>
              <Button type="submit" variant="contained" fullWidth sx={{ height: 40, bgcolor: '#1e40af' }}>
                Filter
              </Button>
            </Grid>
          </Grid>
        </form>
      </Paper>

      {/* Fees Table */}
      <Paper sx={{ borderRadius: 2.5, overflow: 'hidden' }}>
        <TableContainer>
          <Table>
            <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Student ID</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Student Name</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Fee Type</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Course / Batch</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>Final Fee</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>Paid</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>Balance</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Due Date</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700 }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={10} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={36} />
                  </TableCell>
                </TableRow>
              ) : fees.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} align="center" sx={{ py: 6 }}>
                    <Typography variant="body1" color="text.secondary">
                      No fee records found matching your filters.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                fees.map((fee) => (
                  <TableRow key={fee.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700} color="var(--rbg-text-accent)">
                        {fee.studentRbgId}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {fee.studentName}
                      </Typography>
                      {fee.studentPhone && (
                        <Typography variant="caption" color="text.secondary" display="block">
                          {fee.studentPhone}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={
                          fee.feeType === 'COURSE_FEE'
                            ? 'Main Course'
                            : fee.feeType === 'JOB_GUARANTEE_FEE'
                            ? 'Job Guarantee'
                            : 'Other'
                        }
                        size="small"
                        sx={{
                          fontWeight: 600,
                          bgcolor:
                            fee.feeType === 'COURSE_FEE'
                              ? '#e0e7ff'
                              : fee.feeType === 'JOB_GUARANTEE_FEE'
                              ? '#dcfce7'
                              : '#f1f5f9',
                          color:
                            fee.feeType === 'COURSE_FEE'
                              ? '#3730a3'
                              : fee.feeType === 'JOB_GUARANTEE_FEE'
                              ? '#166534'
                              : '#475569',
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {fee.courseName || '—'}
                      </Typography>
                      {fee.batchName && (
                        <Typography variant="caption" color="text.secondary" display="block">
                          {fee.batchName}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={700}>
                        {formatCurrency(fee.finalAmount)}
                      </Typography>
                      {fee.discountAmount > 0 && (
                        <Typography variant="caption" color="text.secondary" display="block">
                          (Discount: {formatCurrency(fee.discountAmount)})
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={600} color="#16a34a">
                        {formatCurrency(fee.paidAmount)}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography
                        variant="body2"
                        fontWeight={700}
                        color={fee.balanceAmount > 0 ? (fee.status === 'OVERDUE' ? '#dc2626' : '#d97706') : '#16a34a'}
                      >
                        {formatCurrency(fee.balanceAmount)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {fee.dueDate || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      {getStatusChip(fee.status)}
                    </TableCell>
                    <TableCell align="center">
                      <Stack direction="row" spacing={0.5} justifyContent="center">
                        <Tooltip title="View Fee Details & Installments">
                          <IconButton size="small" onClick={() => navigate(`/fees/${fee.id}`)} color="primary">
                            <VisibilityIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {hasPermission('PAYMENT_CREATE') && fee.balanceAmount > 0 && fee.status !== 'CANCELLED' && (
                          <Tooltip title="Record Payment">
                            <IconButton
                              size="small"
                              onClick={() => navigate(`/fees/${fee.id}?action=pay`)}
                              sx={{ color: '#16a34a' }}
                            >
                              <PaymentIcon fontSize="small" />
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
        </TableContainer>

        <Divider />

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
          rowsPerPageOptions={[5, 10, 25, 50]}
        />
      </Paper>
    </Box>
  );
};

export default FeeListPage;
