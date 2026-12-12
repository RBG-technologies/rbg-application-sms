import React, { useEffect, useState, useCallback } from 'react';
import {
  Box,
  Button,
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
import ReceiptIcon from '@mui/icons-material/Receipt';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNavigate } from 'react-router-dom';
import { paymentApi, PaymentSearchParams } from '../../api/paymentApi';
import { PaymentItem, PaymentMethod, PaymentStatus } from '../../types/fee';

export const PaymentListPage: React.FC = () => {
  const navigate = useNavigate();

  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalElements, setTotalElements] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const loadPayments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params: PaymentSearchParams = {
        page,
        size: pageSize,
        search: searchTerm.trim() || undefined,
        paymentMethod: selectedMethod ? (selectedMethod as PaymentMethod) : undefined,
        status: selectedStatus ? (selectedStatus as PaymentStatus) : undefined,
        sortBy: 'id',
        sortDir: 'desc',
      };
      const res = await paymentApi.getPayments(params);
      if (res.success && res.data) {
        setPayments(res.data.content || []);
        setTotalElements(res.data.totalElements || 0);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load payments');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, searchTerm, selectedMethod, selectedStatus]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    loadPayments();
  };

  const formatCurrency = (amt: number | undefined | null) => {
    if (amt == null) return '₹0';
    return `₹${Number(amt).toLocaleString('en-IN')}`;
  };

  return (
    <Box sx={{ p: { xs: 0, md: 1 } }}>
      {/* Header */}
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 3 }}>
        <Stack direction="row" alignItems="flex-start" spacing={1.5} sx={{ minWidth: 0 }}>
          <IconButton onClick={() => navigate('/fees')} sx={{ mt: 0.5 }}>
            <ArrowBackIcon />
          </IconButton>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)">
              Payment Transactions
            </Typography>
            <Typography variant="body2" color="text.secondary">
              View all recorded payments, transaction references, and printable receipts
            </Typography>
          </Box>
        </Stack>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Filter Bar */}
      <Paper sx={{ p: 2.5, mb: 3, borderRadius: 2.5 }}>
        <form onSubmit={handleSearchSubmit}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={5}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search by receipt number, student ID, name, or reference..."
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

            <Grid item xs={12} sm={6} md={3}>
              <TextField
                select
                fullWidth
                size="small"
                label="Payment Method"
                value={selectedMethod}
                onChange={(e) => {
                  setSelectedMethod(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="">All Payment Methods</MenuItem>
                <MenuItem value="UPI">UPI</MenuItem>
                <MenuItem value="CASH">Cash</MenuItem>
                <MenuItem value="BANK_TRANSFER">Bank Transfer</MenuItem>
                <MenuItem value="CARD">Card</MenuItem>
                <MenuItem value="CHEQUE">Cheque</MenuItem>
                <MenuItem value="OTHER">Other</MenuItem>
              </TextField>
            </Grid>

            <Grid item xs={12} sm={6} md={2.5}>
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
                <MenuItem value="SUCCESS">Success</MenuItem>
                <MenuItem value="VOIDED">Voided / Reversed</MenuItem>
              </TextField>
            </Grid>

            <Grid item xs={12} md={1.5}>
              <Button type="submit" variant="contained" fullWidth sx={{ height: 40, bgcolor: '#1e40af' }}>
                Filter
              </Button>
            </Grid>
          </Grid>
        </form>
      </Paper>

      {/* Payments Table */}
      <Paper sx={{ borderRadius: 2.5, overflow: 'hidden' }}>
        <TableContainer>
          <Table>
            <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Receipt #</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Student</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Fee Type</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Payment Date</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Method</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Transaction Ref</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>Amount</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700 }}>Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={36} />
                  </TableCell>
                </TableRow>
              ) : payments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                    <Typography variant="body1" color="text.secondary">
                      No payment records found matching your filters.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                payments.map((p) => (
                  <TableRow key={p.id} hover sx={{ opacity: p.status === 'VOIDED' ? 0.6 : 1 }}>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700} color="var(--rbg-text-accent)">
                        {p.receiptNumber}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {p.studentName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        {p.studentRbgId}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={
                          p.feeType === 'COURSE_FEE'
                            ? 'Main Course'
                            : p.feeType === 'JOB_GUARANTEE_FEE'
                            ? 'Job Guarantee'
                            : 'Other'
                        }
                        size="small"
                        sx={{ fontWeight: 600 }}
                      />
                    </TableCell>
                    <TableCell>{p.paymentDate}</TableCell>
                    <TableCell>
                      <Chip label={p.paymentMethod} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption" color="text.secondary">
                        {p.transactionReference || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" fontWeight={700} color={p.status === 'VOIDED' ? 'text.secondary' : '#16a34a'}>
                        {formatCurrency(p.amount)}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        label={p.status}
                        size="small"
                        color={p.status === 'SUCCESS' ? 'success' : 'error'}
                        sx={{ fontWeight: 700 }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title="View & Print Official Receipt">
                        <IconButton
                          size="small"
                          onClick={() => navigate(`/payments/${p.id}/receipt`)}
                          color="primary"
                        >
                          <ReceiptIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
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
          rowsPerPageOptions={[10, 25, 50]}
        />
      </Paper>
    </Box>
  );
};

export default PaymentListPage;
