import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Paper,
  Stack,
  Typography,
  Alert,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PrintIcon from '@mui/icons-material/Print';
import SchoolIcon from '@mui/icons-material/School';
import { useParams, useNavigate } from 'react-router-dom';
import { paymentApi } from '../../api/paymentApi';
import { PaymentReceipt } from '../../types/fee';

export const PaymentReceiptPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const fetchReceipt = async () => {
      try {
        setLoading(true);
        const data = await paymentApi.getReceipt(Number(id));
        setReceipt(data);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load receipt');
      } finally {
        setLoading(false);
      }
    };
    fetchReceipt();
  }, [id]);

  const handlePrint = () => {
    window.print();
  };

  const formatCurrency = (amt: number | undefined | null) => {
    if (amt == null) return '₹0.00';
    return `₹${Number(amt).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !receipt) {
    return (
      <Box sx={{ p: 3, maxWidth: 600, mx: 'auto' }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error || 'Receipt could not be found.'}
        </Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)}>
          Go Back
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 850, mx: 'auto' }}>
      {/* Non-printable action buttons */}
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{
          mb: 3,
          '@media print': {
            display: 'none',
          },
        }}
      >
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)} color="inherit">
          Back
        </Button>
        <Button
          variant="contained"
          startIcon={<PrintIcon />}
          onClick={handlePrint}
          sx={{ bgcolor: '#1e40af', fontWeight: 700 }}
        >
          Print Receipt
        </Button>
      </Stack>

      {/* Printable Receipt Card */}
      <Paper
        elevation={3}
        sx={{
          p: { xs: 3, sm: 5 },
          borderRadius: 3,
          border: '1px solid var(--rbg-border)',
          '@media print': {
            boxShadow: 'none',
            border: 'none',
            p: 0,
            m: 0,
          },
        }}
      >
        {/* Receipt Header */}
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ pb: 3 }}>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <SchoolIcon sx={{ fontSize: 44, color: 'var(--rbg-text-accent)' }} />
            <Box>
              <Typography variant="h4" fontWeight={900} letterSpacing={0.5} color="var(--rbg-text-primary)">
                RBG TECHNOLOGIES
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Professional Training & Placement Institute
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Hyderabad, India • support@rbgtechnologies.com
              </Typography>
            </Box>
          </Stack>

          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="h5" fontWeight={800} color="var(--rbg-text-accent)">
              FEE RECEIPT
            </Typography>
            <Typography variant="subtitle2" fontWeight={700} color="var(--rbg-text-secondary)" sx={{ mt: 0.5 }}>
              Receipt No: {receipt.receiptNumber}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              Date: {receipt.paymentDate}
            </Typography>
            {receipt.status === 'VOIDED' && (
              <Chip label="VOIDED / REVERSED" color="error" size="small" sx={{ mt: 1, fontWeight: 800 }} />
            )}
          </Box>
        </Stack>

        <Divider sx={{ my: 2 }} />

        {/* Student & Course Details */}
        <Grid container spacing={2.5} sx={{ my: 1 }}>
          <Grid item xs={12} sm={6}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              STUDENT DETAILS
            </Typography>
            <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)" sx={{ mt: 0.5 }}>
              {receipt.studentName}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Student ID: <strong>{receipt.studentRbgId}</strong>
            </Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              COURSE & BATCH
            </Typography>
            <Typography variant="body1" fontWeight={700} color="var(--rbg-text-primary)" sx={{ mt: 0.5 }}>
              {receipt.courseName || '—'}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Batch: {receipt.batchName || '—'}
            </Typography>
          </Grid>
        </Grid>

        <Divider sx={{ my: 2 }} />

        {/* Payment Particulars Table */}
        <Box sx={{ my: 2 }}>
          <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ mb: 1, display: 'block' }}>
            PAYMENT PARTICULARS
          </Typography>
          <Paper variant="outlined" sx={{ borderRadius: 2, overflow: 'hidden' }}>
            <Stack direction="row" justifyContent="space-between" sx={{ p: 2, bgcolor: 'var(--rbg-bg-subtle)', borderBottom: '1px solid var(--rbg-border)' }}>
              <Typography variant="body2" fontWeight={700}>
                Description
              </Typography>
              <Typography variant="body2" fontWeight={700}>
                Amount
              </Typography>
            </Stack>

            <Stack direction="row" justifyContent="space-between" sx={{ p: 2, borderBottom: '1px solid var(--rbg-border)' }}>
              <Box>
                <Typography variant="body1" fontWeight={600} color="var(--rbg-text-primary)">
                  {receipt.feeType === 'COURSE_FEE'
                    ? 'Main Course Training Fee'
                    : receipt.feeType === 'JOB_GUARANTEE_FEE'
                    ? 'Job Guarantee Program Placement Fee'
                    : 'Other Fee'}
                </Typography>
                {receipt.feeDescription && (
                  <Typography variant="caption" color="text.secondary">
                    {receipt.feeDescription}
                  </Typography>
                )}
                {receipt.transactionReference && (
                  <Typography variant="caption" color="text.secondary" display="block">
                    Payment Method: {receipt.paymentMethod} (Ref: {receipt.transactionReference})
                  </Typography>
                )}
                {receipt.remarks && (
                  <Typography variant="caption" color="text.secondary" display="block">
                    Notes: {receipt.remarks}
                  </Typography>
                )}
              </Box>
              <Typography variant="h6" fontWeight={800} color="#16a34a">
                {formatCurrency(receipt.amountPaid)}
              </Typography>
            </Stack>
          </Paper>
        </Box>

        {/* Balance Snapshot */}
        <Box sx={{ my: 3, p: 2.5, bgcolor: 'var(--rbg-bg-subtle)', borderRadius: 2, border: '1px solid var(--rbg-border)' }}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={4}>
              <Typography variant="caption" color="text.secondary">
                PREVIOUS BALANCE
              </Typography>
              <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-muted)">
                {formatCurrency(receipt.previousBalance)}
              </Typography>
            </Grid>

            <Grid item xs={12} sm={4}>
              <Typography variant="caption" color="text.secondary">
                AMOUNT PAID
              </Typography>
              <Typography variant="subtitle1" fontWeight={800} color="#16a34a">
                {formatCurrency(receipt.amountPaid)}
              </Typography>
            </Grid>

            <Grid item xs={12} sm={4}>
              <Typography variant="caption" color="text.secondary">
                REMAINING BALANCE
              </Typography>
              <Typography
                variant="subtitle1"
                fontWeight={800}
                color={receipt.remainingBalance > 0 ? '#d97706' : '#16a34a'}
              >
                {formatCurrency(receipt.remainingBalance)}
              </Typography>
            </Grid>
          </Grid>
        </Box>

        {/* Receipt Footer */}
        <Grid container spacing={2} sx={{ pt: 3, mt: 3, borderTop: '1px solid var(--rbg-border)' }}>
          <Grid item xs={12} sm={6}>
            <Typography variant="caption" color="text.secondary">
              COLLECTED BY
            </Typography>
            <Typography variant="body2" fontWeight={600}>
              {receipt.collectedBy || 'Accounts Department'}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              Recorded on: {new Date(receipt.createdAt).toLocaleString('en-IN')}
            </Typography>
          </Grid>

          <Grid item xs={12} sm={6} sx={{ textAlign: { xs: 'left', sm: 'right' } }}>
            <Box sx={{ display: 'inline-block', textAlign: 'center', minWidth: 160 }}>
              <Box sx={{ borderBottom: '1px dashed #94a3b8', height: 40 }} />
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                Authorized Institute Signatory
              </Typography>
            </Box>
          </Grid>
        </Grid>

        <Typography
          variant="caption"
          color="text.secondary"
          align="center"
          display="block"
          sx={{ mt: 4, pt: 2, borderTop: '1px dotted var(--rbg-border-strong)' }}
        >
          This is a computer-generated official receipt for fee collection at RBG Technologies. No physical signature required.
        </Typography>
      </Paper>
    </Box>
  );
};

export default PaymentReceiptPage;
