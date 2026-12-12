import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Grid,
  Box,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Paper,
  CircularProgress,
  Alert,
} from '@mui/material';
import PaymentsIcon from '@mui/icons-material/Payments';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { useNavigate } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Cell,
} from 'recharts';
import { FeeAnalytics } from '../../types/dashboard';
import { formatCurrency } from '../../utils/formatters';

interface FeeSectionProps {
  data: FeeAnalytics | null;
  loading: boolean;
  error?: string | null;
}

export const FeeSection: React.FC<FeeSectionProps> = ({
  data,
  loading,
  error,
}) => {
  const navigate = useNavigate();

  if (loading) {
    return (
      <Card sx={{ p: 4, textAlign: 'center', borderRadius: 3, mb: 3 }}>
        <CircularProgress size={36} />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          Loading fee and financial analytics...
        </Typography>
      </Card>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
        {error}
      </Alert>
    );
  }

  if (!data) return null;

  const { summary, monthlyCollections, overdueFees } = data;

  const barChartData = [
    { name: 'Total Fees', amount: summary?.totalFees || 0, color: '#1e40af' },
    { name: 'Collected', amount: summary?.totalCollected || 0, color: '#16a34a' },
    { name: 'Outstanding', amount: summary?.totalOutstanding || 0, color: '#d97706' },
    { name: 'Overdue', amount: summary?.totalOverdue || 0, color: '#dc2626' },
  ];

  return (
    <Box sx={{ mb: 4 }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
        <PaymentsIcon color="primary" />
        <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)">
          Fees & Payment Analytics
        </Typography>
      </Stack>

      <Grid container spacing={3}>
        {/* Fee Collection Breakdown Chart */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%', borderRadius: 3, border: '1px solid var(--rbg-border)' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="subtitle2" fontWeight={700} color="text.secondary" gutterBottom>
                FEE COLLECTION STATUS
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                Institute fee collection distribution vs balance & overdue
              </Typography>

              <Box sx={{ width: '100%', height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barChartData} margin={{ top: 10, right: 20, left: 10, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--rbg-border)" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      tickFormatter={(v) => `₹${v >= 100000 ? (v / 100000).toFixed(1) + 'L' : v}`}
                    />
                    <RechartsTooltip formatter={(val: number) => [formatCurrency(val), 'Amount']} />
                    <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                      {barChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Box>

              <Stack direction="row" justifyContent="space-around" sx={{ mt: 1, pt: 1.5, borderTop: '1px solid var(--rbg-border)' }}>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary">Total</Typography>
                  <Typography variant="subtitle2" fontWeight={700} color="var(--rbg-text-accent)">
                    {formatCurrency(summary?.totalFees)}
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary">Collected</Typography>
                  <Typography variant="subtitle2" fontWeight={700} color="#16a34a">
                    {formatCurrency(summary?.totalCollected)}
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary">Outstanding</Typography>
                  <Typography variant="subtitle2" fontWeight={700} color="#d97706">
                    {formatCurrency(summary?.totalOutstanding)}
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="caption" color="text.secondary">Overdue</Typography>
                  <Typography variant="subtitle2" fontWeight={700} color="#dc2626">
                    {formatCurrency(summary?.totalOverdue)}
                  </Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Monthly Payment Collections Chart */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%', borderRadius: 3, border: '1px solid var(--rbg-border)' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="subtitle2" fontWeight={700} color="text.secondary" gutterBottom>
                MONTHLY COLLECTIONS
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                Fee revenue received month by month
              </Typography>

              {monthlyCollections && monthlyCollections.length > 0 ? (
                <Box sx={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={monthlyCollections} margin={{ top: 10, right: 20, left: 10, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--rbg-border)" />
                      <XAxis dataKey="monthName" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        tickFormatter={(v) => `₹${v >= 100000 ? (v / 100000).toFixed(1) + 'L' : v}`}
                      />
                      <RechartsTooltip formatter={(val: number) => [formatCurrency(val), 'Collection']} />
                      <Line
                        type="monotone"
                        dataKey="amount"
                        name="Collection"
                        stroke="#16a34a"
                        strokeWidth={3}
                        dot={{ r: 5, fill: '#16a34a' }}
                        activeDot={{ r: 7 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </Box>
              ) : (
                <Box sx={{ py: 8, textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    No payment collection transactions for selected filter
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Overdue Fees Table */}
        <Grid item xs={12}>
          <Card sx={{ borderRadius: 3, border: '1px solid var(--rbg-border)' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} sx={{ mb: 2 }}>
                <Box>
                  <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)">
                    Overdue Fees
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Student accounts with overdue pending fee balances
                  </Typography>
                </Box>
                {overdueFees && overdueFees.length > 0 && (
                  <Chip
                    icon={<WarningAmberIcon fontSize="small" />}
                    label={`${overdueFees.length} accounts overdue`}
                    size="small"
                    color="error"
                    sx={{ fontWeight: 700 }}
                  />
                )}
              </Stack>

              {overdueFees && overdueFees.length > 0 ? (
                <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2 }}>
                  <Table size="small">
                    <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Student ID</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Student Name</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Course</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Batch</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Total Payable</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Paid</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Outstanding</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Due Date</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700, color: 'var(--rbg-text-muted)' }}>Status</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {overdueFees.slice(0, 10).map((f) => (
                        <TableRow
                          key={f.feeId}
                          hover
                          sx={{ cursor: 'pointer' }}
                          onClick={() => navigate(`/students/${f.studentId}`)}
                        >
                          <TableCell sx={{ fontWeight: 700, color: 'var(--rbg-text-accent)' }}>{f.studentCode}</TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{f.studentName}</TableCell>
                          <TableCell>{f.courseName || '-'}</TableCell>
                          <TableCell>{f.batchNumber ? `Batch #${f.batchNumber}` : '-'}</TableCell>
                          <TableCell align="right">{formatCurrency(f.totalPayable)}</TableCell>
                          <TableCell align="right" sx={{ color: '#16a34a', fontWeight: 600 }}>
                            {formatCurrency(f.paidAmount)}
                          </TableCell>
                          <TableCell align="right" sx={{ color: '#dc2626', fontWeight: 700 }}>
                            {formatCurrency(f.outstandingAmount)}
                          </TableCell>
                          <TableCell align="center">{f.dueDate || '-'}</TableCell>
                          <TableCell align="center">
                            <Chip label={f.status} size="small" color="error" sx={{ fontWeight: 700, height: 22 }} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              ) : (
                <Box sx={{ p: 4, textAlign: 'center', bgcolor: 'var(--rbg-bg-subtle)', borderRadius: 2 }}>
                  <CheckCircleOutlineIcon color="success" sx={{ fontSize: 36, mb: 1 }} />
                  <Typography variant="body2" fontWeight={600} color="var(--rbg-text-primary)">
                    No overdue fees pending!
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    All student fee installments are currently up to date.
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};
