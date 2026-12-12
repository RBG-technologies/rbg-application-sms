import React, { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
  Alert,
} from '@mui/material';
import ReceiptIcon from '@mui/icons-material/Receipt';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import { useNavigate } from 'react-router-dom';
import { feeApi } from '../../api/feeApi';
import { paymentApi } from '../../api/paymentApi';
import { StudentFeeProfile, PaymentItem, FeeStatus } from '../../types/fee';

export const StudentFeesSelfPage: React.FC = () => {
  const navigate = useNavigate();

  const [profile, setProfile] = useState<StudentFeeProfile | null>(null);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        const [profileData, paymentData] = await Promise.all([
          feeApi.getMyFees(),
          paymentApi.getMyPayments(),
        ]);
        setProfile(profileData);
        setPayments(paymentData);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load your fee information');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const formatCurrency = (amt: number | undefined | null) => {
    if (amt == null) return '₹0';
    return `₹${Number(amt).toLocaleString('en-IN')}`;
  };

  const getStatusChip = (status: FeeStatus) => {
    switch (status) {
      case 'PAID':
        return <Chip label="PAID" color="success" size="small" sx={{ fontWeight: 700 }} />;
      case 'PARTIALLY_PAID':
        return <Chip label="PARTIALLY PAID" color="info" size="small" sx={{ fontWeight: 700 }} />;
      case 'PENDING':
        return <Chip label="PENDING" color="warning" size="small" sx={{ fontWeight: 700 }} />;
      case 'OVERDUE':
        return <Chip label="OVERDUE" color="error" size="small" sx={{ fontWeight: 700 }} />;
      default:
        return <Chip label={status} size="small" />;
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !profile) {
    return (
      <Box sx={{ p: 3, maxWidth: 600, mx: 'auto' }}>
        <Alert severity="error">{error || 'Unable to retrieve fee records.'}</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, maxWidth: 1000, mx: 'auto' }}>
      {/* Header */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)">
            My Fees & Payments
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Financial summary, active course installments, and downloadable official payment receipts
          </Typography>
        </Box>
        <Chip label={profile.studentRbgId} color="primary" sx={{ fontWeight: 700 }} />
      </Stack>

      {/* Summary Cards */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}>
          <Card sx={{ borderRadius: 2.5, borderLeft: '5px solid #2563eb' }}>
            <CardContent sx={{ p: 2 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>
                    TOTAL FEES PAYABLE
                  </Typography>
                  <Typography variant="h5" fontWeight={800} color="var(--rbg-text-heading)" sx={{ mt: 0.5 }}>
                    {formatCurrency(profile.totalFees)}
                  </Typography>
                </Box>
                <AccountBalanceWalletIcon sx={{ fontSize: 36, color: '#93c5fd' }} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={4}>
          <Card sx={{ borderRadius: 2.5, borderLeft: '5px solid #16a34a' }}>
            <CardContent sx={{ p: 2 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>
                    TOTAL PAID
                  </Typography>
                  <Typography variant="h5" fontWeight={800} color="#16a34a" sx={{ mt: 0.5 }}>
                    {formatCurrency(profile.totalPaid)}
                  </Typography>
                </Box>
                <CheckCircleOutlineIcon sx={{ fontSize: 36, color: '#86efac' }} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={4}>
          <Card
            sx={{
              borderRadius: 2.5,
              borderLeft: `5px solid ${profile.totalBalance > 0 ? '#d97706' : '#16a34a'}`,
            }}
          >
            <CardContent sx={{ p: 2 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>
                    OUTSTANDING BALANCE
                  </Typography>
                  <Typography
                    variant="h5"
                    fontWeight={800}
                    color={profile.totalBalance > 0 ? '#d97706' : '#16a34a'}
                    sx={{ mt: 0.5 }}
                  >
                    {formatCurrency(profile.totalBalance)}
                  </Typography>
                </Box>
                <PendingActionsIcon sx={{ fontSize: 36, color: '#fde047' }} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Stack spacing={3}>
        {/* Fee Components */}
        <Paper sx={{ p: 3, borderRadius: 2.5 }}>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
            Fee Breakdown
          </Typography>
          <TableContainer sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2 }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Fee Type</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Description</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Final Fee</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Paid</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Balance</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Due Date</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700 }}>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {profile.fees.map((f) => (
                  <TableRow key={f.id} hover>
                    <TableCell>
                      <Chip
                        label={
                          f.feeType === 'COURSE_FEE'
                            ? 'Main Course'
                            : f.feeType === 'JOB_GUARANTEE_FEE'
                            ? 'Job Guarantee'
                            : 'Other'
                        }
                        size="small"
                        sx={{ fontWeight: 600 }}
                      />
                    </TableCell>
                    <TableCell>{f.description || '—'}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600 }}>{formatCurrency(f.finalAmount)}</TableCell>
                    <TableCell align="right" sx={{ color: '#16a34a', fontWeight: 600 }}>{formatCurrency(f.paidAmount)}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: f.balanceAmount > 0 ? '#d97706' : '#16a34a' }}>
                      {formatCurrency(f.balanceAmount)}
                    </TableCell>
                    <TableCell>{f.dueDate || '—'}</TableCell>
                    <TableCell align="center">{getStatusChip(f.status)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>

        {/* Payment History & Receipts */}
        <Paper sx={{ p: 3, borderRadius: 2.5 }}>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
            Payment History & Receipts ({payments.length})
          </Typography>
          {payments.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
              No payments have been recorded yet.
            </Typography>
          ) : (
            <TableContainer sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2 }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Receipt #</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Payment Date</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Method</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>Amount Paid</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 700 }}>Status</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 700 }}>Official Receipt</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {payments.map((p) => (
                    <TableRow key={p.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700} color="var(--rbg-text-accent)">
                          {p.receiptNumber}
                        </Typography>
                      </TableCell>
                      <TableCell>{p.paymentDate}</TableCell>
                      <TableCell>
                        <Chip label={p.paymentMethod} size="small" variant="outlined" />
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" fontWeight={700} color="#16a34a">
                          {formatCurrency(p.amount)}
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
                        <Chip label={p.status} size="small" color={p.status === 'SUCCESS' ? 'success' : 'error'} />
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
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      </Stack>
    </Box>
  );
};

export default StudentFeesSelfPage;
