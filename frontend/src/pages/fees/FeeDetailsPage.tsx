import React, { useEffect, useState, useCallback } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  Alert,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import ReceiptIcon from '@mui/icons-material/Receipt';
import BlockIcon from '@mui/icons-material/Block';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { feeApi } from '../../api/feeApi';
import { paymentApi } from '../../api/paymentApi';
import { StudentFee, PaymentItem, PaymentMethod, FeeStatus, RecordPaymentRequest } from '../../types/fee';
import { useAuth } from '../../context/AuthContext';

export const FeeDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();

  const [fee, setFee] = useState<StudentFee | null>(null);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add Payment Modal State
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payDate, setPayDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('UPI');
  const [payReference, setPayReference] = useState('');
  const [payRemarks, setPayRemarks] = useState('');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  // Void Payment Modal State
  const [voidModalOpen, setVoidModalOpen] = useState(false);
  const [selectedPaymentToVoid, setSelectedPaymentToVoid] = useState<PaymentItem | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [voiding, setVoiding] = useState(false);
  const [voidError, setVoidError] = useState<string | null>(null);

  const loadFeeDetails = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const feeData = await feeApi.getFeeById(Number(id));
      setFee(feeData);

      // Load associated payments
      const payRes = await paymentApi.getPayments({ studentFeeId: Number(id), size: 50 });
      setPayments(payRes.data?.content || []);

      // If URL has ?action=pay, auto open payment dialog
      if (searchParams.get('action') === 'pay' && feeData.balanceAmount > 0) {
        setPayAmount(feeData.balanceAmount);
        setPayModalOpen(true);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load fee details');
    } finally {
      setLoading(false);
    }
  }, [id, searchParams]);

  useEffect(() => {
    loadFeeDetails();
  }, [loadFeeDetails]);

  const handleOpenPayModal = () => {
    if (!fee) return;
    setPayAmount(fee.balanceAmount);
    setPayDate(new Date().toISOString().split('T')[0]);
    setPayMethod('UPI');
    setPayReference('');
    setPayRemarks('');
    setPayError(null);
    setPayModalOpen(true);
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fee) return;
    setPayError(null);

    if (payAmount <= 0) {
      setPayError('Payment amount must be greater than 0.');
      return;
    }

    if (payAmount > fee.balanceAmount) {
      setPayError(`Payment amount cannot exceed outstanding balance of ₹${fee.balanceAmount.toLocaleString('en-IN')}`);
      return;
    }

    try {
      setPaying(true);
      const payload: RecordPaymentRequest = {
        studentFeeId: fee.id,
        amount: payAmount,
        paymentDate: payDate,
        paymentMethod: payMethod,
        transactionReference: payReference.trim() || undefined,
        remarks: payRemarks.trim() || undefined,
      };

      const receipt = await paymentApi.recordPayment(payload);
      setPayModalOpen(false);
      // Navigate to printable receipt
      if (receipt.paymentId) {
        navigate(`/payments/${receipt.paymentId}/receipt`);
      } else {
        loadFeeDetails();
      }
    } catch (err: any) {
      setPayError(err.response?.data?.message || 'Failed to record payment');
    } finally {
      setPaying(false);
    }
  };

  const handleOpenVoidModal = (payment: PaymentItem) => {
    setSelectedPaymentToVoid(payment);
    setVoidReason('');
    setVoidError(null);
    setVoidModalOpen(true);
  };

  const handleConfirmVoid = async () => {
    if (!selectedPaymentToVoid) return;
    if (!voidReason.trim()) {
      setVoidError('Please provide a reason for reversing this payment.');
      return;
    }

    try {
      setVoiding(true);
      await paymentApi.voidPayment(selectedPaymentToVoid.id, { reason: voidReason.trim() });
      setVoidModalOpen(false);
      loadFeeDetails();
    } catch (err: any) {
      setVoidError(err.response?.data?.message || 'Failed to void payment');
    } finally {
      setVoiding(false);
    }
  };

  const formatCurrency = (amt: number | undefined | null) => {
    if (amt == null) return '₹0';
    return `₹${Number(amt).toLocaleString('en-IN')}`;
  };

  const getStatusChip = (status: FeeStatus) => {
    switch (status) {
      case 'PAID':
        return <Chip label="PAID" color="success" sx={{ fontWeight: 700 }} />;
      case 'PARTIALLY_PAID':
        return <Chip label="PARTIALLY PAID" color="info" sx={{ fontWeight: 700 }} />;
      case 'PENDING':
        return <Chip label="PENDING" color="warning" sx={{ fontWeight: 700 }} />;
      case 'OVERDUE':
        return <Chip label="OVERDUE" color="error" sx={{ fontWeight: 700 }} />;
      case 'WAIVED':
        return <Chip label="WAIVED" sx={{ bgcolor: '#e2e8f0', color: 'var(--rbg-text-muted)', fontWeight: 700 }} />;
      case 'CANCELLED':
        return <Chip label="CANCELLED" sx={{ bgcolor: '#cbd5e1', color: '#64748b', fontWeight: 700 }} />;
      default:
        return <Chip label={status} />;
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !fee) {
    return (
      <Box sx={{ p: 3, maxWidth: 800, mx: 'auto' }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error || 'Fee record not found.'}
        </Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/fees')}>
          Back to Fees
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, maxWidth: 1100, mx: 'auto' }}>
      {/* Top Header */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <IconButton onClick={() => navigate('/fees')}>
            <ArrowBackIcon />
          </IconButton>
          <Box>
            <Stack direction="row" alignItems="center" spacing={1.5}>
              <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)">
                {fee.studentName}
              </Typography>
              <Chip label={fee.studentRbgId} color="primary" sx={{ fontWeight: 700 }} />
              {getStatusChip(fee.status)}
            </Stack>
            <Typography variant="body2" color="text.secondary">
              {fee.courseName ? `${fee.courseName} • ` : ''}
              {fee.batchName ? `${fee.batchName} • ` : ''}
              {fee.feeType === 'COURSE_FEE'
                ? 'Main Course Fee'
                : fee.feeType === 'JOB_GUARANTEE_FEE'
                ? 'Job Guarantee Program Fee'
                : 'Other Fee'}
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" spacing={1.5}>
          <Button
            variant="outlined"
            onClick={() => navigate(`/students/${fee.studentId}`)}
            sx={{ textTransform: 'none' }}
          >
            View Student 360
          </Button>
          {hasPermission('PAYMENT_CREATE') && fee.balanceAmount > 0 && fee.status !== 'CANCELLED' && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleOpenPayModal}
              sx={{ bgcolor: '#16a34a', textTransform: 'none', fontWeight: 700, '&:hover': { bgcolor: '#15803d' } }}
            >
              Add Payment
            </Button>
          )}
        </Stack>
      </Stack>

      <Stack spacing={3}>
        {/* Financial Summary Cards */}
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={2.4}>
            <Paper sx={{ p: 2, borderRadius: 2, borderLeft: '4px solid #64748b' }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>
                ORIGINAL FEE
              </Typography>
              <Typography variant="h6" fontWeight={800} color="var(--rbg-text-secondary)">
                {formatCurrency(fee.originalAmount)}
              </Typography>
            </Paper>
          </Grid>

          <Grid item xs={12} sm={6} md={2.4}>
            <Paper sx={{ p: 2, borderRadius: 2, borderLeft: '4px solid #8b5cf6' }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>
                DISCOUNT
              </Typography>
              <Typography variant="h6" fontWeight={800} color="#7c3aed">
                {formatCurrency(fee.discountAmount)}
              </Typography>
            </Paper>
          </Grid>

          <Grid item xs={12} sm={6} md={2.4}>
            <Paper sx={{ p: 2, borderRadius: 2, borderLeft: '4px solid #2563eb' }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>
                FINAL PAYABLE
              </Typography>
              <Typography variant="h6" fontWeight={800} color="var(--rbg-text-accent)">
                {formatCurrency(fee.finalAmount)}
              </Typography>
            </Paper>
          </Grid>

          <Grid item xs={12} sm={6} md={2.4}>
            <Paper sx={{ p: 2, borderRadius: 2, borderLeft: '4px solid #16a34a' }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>
                TOTAL PAID
              </Typography>
              <Typography variant="h6" fontWeight={800} color="#16a34a">
                {formatCurrency(fee.paidAmount)}
              </Typography>
            </Paper>
          </Grid>

          <Grid item xs={12} sm={6} md={2.4}>
            <Paper
              sx={{
                p: 2,
                borderRadius: 2,
                borderLeft: `4px solid ${fee.balanceAmount > 0 ? (fee.status === 'OVERDUE' ? '#dc2626' : '#d97706') : '#16a34a'}`,
              }}
            >
              <Typography variant="caption" color="text.secondary" fontWeight={700}>
                OUTSTANDING
              </Typography>
              <Typography
                variant="h6"
                fontWeight={800}
                color={fee.balanceAmount > 0 ? (fee.status === 'OVERDUE' ? '#dc2626' : '#d97706') : '#16a34a'}
              >
                {formatCurrency(fee.balanceAmount)}
              </Typography>
            </Paper>
          </Grid>
        </Grid>

        {/* Due Date & Description */}
        <Paper sx={{ p: 2.5, borderRadius: 2.5 }}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={4}>
              <Typography variant="caption" color="text.secondary">
                FEE DESCRIPTION
              </Typography>
              <Typography variant="body1" fontWeight={600}>
                {fee.description || 'Standard Course Fee'}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Typography variant="caption" color="text.secondary">
                FINAL DUE DATE
              </Typography>
              <Typography variant="body1" fontWeight={600}>
                {fee.dueDate || 'Not Specified'}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Typography variant="caption" color="text.secondary">
                CREATED AT
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {new Date(fee.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </Typography>
            </Grid>
          </Grid>
        </Paper>

        {/* Installment Plan Timeline */}
        {fee.installments && fee.installments.length > 0 && (
          <Paper sx={{ p: 3, borderRadius: 2.5 }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>
              Installment Schedule ({fee.installments.length} Installments)
            </Typography>
            <TableContainer sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2 }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Installment</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Due Date</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>Scheduled Amount</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>Paid Amount</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>Balance</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 700 }}>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {fee.installments.map((inst) => (
                    <TableRow key={inst.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>
                          Installment #{inst.installmentNumber}
                        </Typography>
                      </TableCell>
                      <TableCell>{inst.dueDate}</TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" fontWeight={600}>
                          {formatCurrency(inst.amount)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" color="#16a34a" fontWeight={600}>
                          {formatCurrency(inst.paidAmount)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography
                          variant="body2"
                          fontWeight={700}
                          color={inst.balance > 0 ? (inst.status === 'OVERDUE' ? '#dc2626' : '#d97706') : '#16a34a'}
                        >
                          {formatCurrency(inst.balance)}
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          label={inst.status}
                          size="small"
                          color={
                            inst.status === 'PAID'
                              ? 'success'
                              : inst.status === 'PARTIALLY_PAID'
                              ? 'info'
                              : inst.status === 'OVERDUE'
                              ? 'error'
                              : 'warning'
                          }
                          sx={{ fontWeight: 700 }}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        )}

        {/* Payment History */}
        <Paper sx={{ p: 3, borderRadius: 2.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
            <Typography variant="h6" fontWeight={700}>
              Payment History ({payments.length})
            </Typography>
            {hasPermission('PAYMENT_CREATE') && fee.balanceAmount > 0 && fee.status !== 'CANCELLED' && (
              <Button
                variant="outlined"
                size="small"
                startIcon={<AddIcon />}
                onClick={handleOpenPayModal}
                sx={{ textTransform: 'none' }}
              >
                Record Payment
              </Button>
            )}
          </Stack>

          {payments.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
              No payments have been recorded yet against this fee.
            </Typography>
          ) : (
            <TableContainer sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2 }}>
              <Table size="small">
                <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Receipt #</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Payment Date</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Method</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Reference</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>Amount Paid</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>Prev. Balance</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>Rem. Balance</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 700 }}>Status</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 700 }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {payments.map((p) => (
                    <TableRow key={p.id} hover sx={{ opacity: p.status === 'VOIDED' ? 0.6 : 1 }}>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700} color="var(--rbg-text-accent)">
                          {p.receiptNumber}
                        </Typography>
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
                      <TableCell align="right">{formatCurrency(p.previousBalance)}</TableCell>
                      <TableCell align="right">{formatCurrency(p.remainingBalance)}</TableCell>
                      <TableCell align="center">
                        <Chip
                          label={p.status}
                          size="small"
                          color={p.status === 'SUCCESS' ? 'success' : 'error'}
                          sx={{ fontWeight: 700 }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Stack direction="row" spacing={0.5} justifyContent="center">
                          <Tooltip title="View & Print Official Receipt">
                            <IconButton
                              size="small"
                              onClick={() => navigate(`/payments/${p.id}/receipt`)}
                              color="primary"
                            >
                              <ReceiptIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          {hasPermission('PAYMENT_DELETE') && p.status === 'SUCCESS' && (
                            <Tooltip title="Void / Reverse Payment">
                              <IconButton
                                size="small"
                                onClick={() => handleOpenVoidModal(p)}
                                sx={{ color: '#dc2626' }}
                              >
                                <BlockIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      </Stack>

      {/* Record Payment Dialog */}
      <Dialog open={payModalOpen} onClose={() => setPayModalOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleRecordPayment}>
          <DialogTitle sx={{ fontWeight: 800 }}>Record Payment</DialogTitle>
          <Divider />
          <DialogContent sx={{ py: 2.5 }}>
            {payError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {payError}
              </Alert>
            )}

            {/* Student & Course Summary */}
            <Box sx={{ mb: 2, p: 1.5, bgcolor: 'var(--rbg-bg-subtle)', borderRadius: 2, border: '1px solid var(--rbg-border)' }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="body2" fontWeight={700} color="var(--rbg-text-primary)">
                    {fee.studentName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {fee.courseName} | {fee.batchName || `Batch #${fee.batchId}`}
                  </Typography>
                </Box>
                <Chip
                  label={fee.studentRbgId || `ID #${fee.studentId}`}
                  size="small"
                  color="primary"
                  sx={{ fontWeight: 700 }}
                />
              </Stack>
            </Box>

            {/* Real-time Balance Calculation Preview */}
            <Card sx={{ bgcolor: 'var(--rbg-bg-soft-blue)', border: '1px solid #bfdbfe', mb: 2.5, borderRadius: 2 }}>
              <CardContent sx={{ py: 1.5 }}>
                <Grid container spacing={1} alignItems="center">
                  <Grid item xs={4}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      Outstanding Before
                    </Typography>
                    <Typography variant="body1" fontWeight={700} color="var(--rbg-text-accent)">
                      {formatCurrency(fee.balanceAmount)}
                    </Typography>
                  </Grid>
                  <Grid item xs={4}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      Payment
                    </Typography>
                    <Typography variant="body1" fontWeight={700} color="#16a34a">
                      {formatCurrency(payAmount || 0)}
                    </Typography>
                  </Grid>
                  <Grid item xs={4}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      Outstanding After
                    </Typography>
                    <Typography
                      variant="body1"
                      fontWeight={800}
                      color={fee.balanceAmount - (payAmount || 0) <= 0 ? '#16a34a' : '#dc2626'}
                    >
                      {formatCurrency(Math.max(0, fee.balanceAmount - (payAmount || 0)))}
                    </Typography>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

            <Stack spacing={2}>
              <TextField
                fullWidth
                type="number"
                label="Payment Amount (₹) *"
                required
                value={payAmount}
                onChange={(e) => setPayAmount(Number(e.target.value) || 0)}
                InputProps={{
                  startAdornment: <Typography sx={{ mr: 1, color: 'text.secondary' }}>₹</Typography>,
                }}
                helperText={`Max payable: ₹${fee.balanceAmount.toLocaleString('en-IN')}`}
              />

              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    type="date"
                    label="Payment Date *"
                    required
                    InputLabelProps={{ shrink: true }}
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    select
                    fullWidth
                    label="Payment Method *"
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                  >
                    <MenuItem value="UPI">UPI (GPay / PhonePe / Paytm)</MenuItem>
                    <MenuItem value="CASH">Cash</MenuItem>
                    <MenuItem value="BANK_TRANSFER">Bank Transfer (NEFT / IMPS)</MenuItem>
                    <MenuItem value="CARD">Debit / Credit Card</MenuItem>
                    <MenuItem value="CHEQUE">Cheque</MenuItem>
                    <MenuItem value="OTHER">Other</MenuItem>
                  </TextField>
                </Grid>
              </Grid>

              <TextField
                fullWidth
                label="Transaction Reference / Cheque No."
                placeholder="e.g. UPI Ref, NEFT UTR, or Cheque Number"
                value={payReference}
                onChange={(e) => setPayReference(e.target.value)}
              />

              <TextField
                fullWidth
                label="Remarks / Notes"
                placeholder="e.g. Received at front desk"
                value={payRemarks}
                onChange={(e) => setPayRemarks(e.target.value)}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setPayModalOpen(false)} color="inherit">
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={paying || payAmount <= 0 || payAmount > fee.balanceAmount}
              sx={{ bgcolor: '#16a34a', fontWeight: 700, '&:hover': { bgcolor: '#15803d' } }}
            >
              {paying ? 'Recording...' : 'Record Payment & Print Receipt'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Void / Reverse Payment Dialog */}
      <Dialog open={voidModalOpen} onClose={() => setVoidModalOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 800, color: '#dc2626' }}>
          Void Payment #{selectedPaymentToVoid?.receiptNumber}
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ py: 2.5 }}>
          {voidError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {voidError}
            </Alert>
          )}
          <Typography variant="body2" paragraph>
            Reversing this payment of <strong>{formatCurrency(selectedPaymentToVoid?.amount)}</strong> will restore the student's
            outstanding fee balance and recalculate installment status. This action is auditable and non-destructive.
          </Typography>
          <TextField
            fullWidth
            required
            label="Reason for Void / Reversal *"
            multiline
            rows={3}
            placeholder="e.g. Incorrect cash entry recorded by mistake"
            value={voidReason}
            onChange={(e) => setVoidReason(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setVoidModalOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={voiding || !voidReason.trim()}
            onClick={handleConfirmVoid}
            sx={{ bgcolor: '#dc2626', fontWeight: 700, '&:hover': { bgcolor: '#b91c1c' } }}
          >
            {voiding ? 'Reversing...' : 'Confirm Reversal'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default FeeDetailsPage;
