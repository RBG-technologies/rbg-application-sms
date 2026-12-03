import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Button,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  CircularProgress,
  Alert
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import RefreshIcon from '@mui/icons-material/Refresh';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import { notificationApi } from '../../api/notificationApi';
import { FeeReminder } from '../../types/notification';

export const FeeRemindersPage: React.FC = () => {
  const [candidates, setCandidates] = useState<FeeReminder[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Dialog state
  const [selectedCandidate, setSelectedCandidate] = useState<FeeReminder | null>(null);
  const [customMessage, setCustomMessage] = useState<string>('');
  const [sending, setSending] = useState<boolean>(false);

  const loadCandidates = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await notificationApi.getPendingFeeReminders();
      setCandidates(data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load fee reminder candidates.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCandidates();
  }, []);

  const handleOpenDialog = (candidate: FeeReminder) => {
    setSelectedCandidate(candidate);
    setCustomMessage(
      `Dear ${candidate.studentName}, your outstanding fee of ₹${candidate.balanceAmount.toLocaleString()} is due. Kindly clear the pending balance at the accounts desk.`
    );
  };

  const handleCloseDialog = () => {
    setSelectedCandidate(null);
    setCustomMessage('');
  };

  const handleSendReminder = async () => {
    if (!selectedCandidate) return;
    setSending(true);
    setError(null);
    try {
      await notificationApi.sendFeeReminder(selectedCandidate.studentFeeId, customMessage);
      setSuccessMsg(`Fee reminder successfully dispatched for ${selectedCandidate.studentName} (${selectedCandidate.studentCode}).`);
      handleCloseDialog();
      loadCandidates();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send fee reminder.');
    } finally {
      setSending(false);
    }
  };

  const formatCurrency = (val: number) => `₹${(val || 0).toLocaleString()}`;

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1200, mx: 'auto' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" fontWeight={700} gutterBottom>
            Fee Reminders
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Identify students with outstanding fees and send timely payment reminder notifications.
          </Typography>
        </Box>
        <Button
          startIcon={<RefreshIcon />}
          variant="outlined"
          onClick={loadCandidates}
          disabled={loading}
          sx={{ textTransform: 'none', fontWeight: 600 }}
        >
          Refresh List
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {successMsg && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccessMsg(null)}>
          {successMsg}
        </Alert>
      )}

      <Paper sx={{ borderRadius: 2, overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
        {loading ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <CircularProgress />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              Scanning fee records...
            </Typography>
          </Box>
        ) : candidates.length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <CheckCircleIcon sx={{ fontSize: 48, color: 'success.main', mb: 1.5 }} />
            <Typography variant="h6" fontWeight={600}>
              All Clean!
            </Typography>
            <Typography variant="body2" color="text.secondary">
              There are no pending fee reminder follow-ups required at this moment.
            </Typography>
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead sx={{ bgcolor: 'background.default' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Student ID</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Student Name</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Course & Batch</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Total Payable</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Paid</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="right">Outstanding</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="center">Due Information</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="center">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {candidates.map((candidate) => (
                  <TableRow key={candidate.studentFeeId} hover>
                    <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
                      {candidate.studentCode}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>
                      {candidate.studentName}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={500}>
                        {candidate.courseName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {candidate.batchName}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      {formatCurrency(candidate.totalPayable)}
                    </TableCell>
                    <TableCell align="right" sx={{ color: 'success.main', fontWeight: 500 }}>
                      {formatCurrency(candidate.paidAmount)}
                    </TableCell>
                    <TableCell align="right" sx={{ color: 'error.main', fontWeight: 700 }}>
                      {formatCurrency(candidate.balanceAmount)}
                    </TableCell>
                    <TableCell align="center">
                      {candidate.dueDate ? (
                        <Box>
                          <Typography variant="caption" display="block">
                            Due: {candidate.dueDate}
                          </Typography>
                          {candidate.daysOverdue > 0 ? (
                            <Chip
                              size="small"
                              label={`${candidate.daysOverdue}d Overdue`}
                              color="error"
                              sx={{ height: 20, fontSize: '0.65rem' }}
                            />
                          ) : (
                            <Chip
                              size="small"
                              label="Approaching"
                              color="warning"
                              sx={{ height: 20, fontSize: '0.65rem' }}
                            />
                          )}
                        </Box>
                      ) : (
                        <Chip
                          size="small"
                          label="Pending"
                          color="default"
                          sx={{ height: 20, fontSize: '0.65rem' }}
                        />
                      )}
                    </TableCell>
                    <TableCell align="center">
                      <Button
                        size="small"
                        variant="contained"
                        startIcon={<SendIcon />}
                        onClick={() => handleOpenDialog(candidate)}
                        sx={{ textTransform: 'none', fontWeight: 600 }}
                      >
                        Send Reminder
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Reminder Dialog */}
      <Dialog open={Boolean(selectedCandidate)} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
          <ReceiptLongIcon color="primary" />
          Send Fee Payment Reminder
        </DialogTitle>
        <DialogContent dividers>
          {selectedCandidate && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="body2" color="text.secondary">
                Recipient: <strong>{selectedCandidate.studentName}</strong> ({selectedCandidate.studentCode})
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Outstanding Balance: <strong style={{ color: '#d32f2f' }}>{formatCurrency(selectedCandidate.balanceAmount)}</strong>
              </Typography>
            </Box>
          )}
          <TextField
            fullWidth
            multiline
            rows={4}
            label="Reminder Message"
            value={customMessage}
            onChange={(e) => setCustomMessage(e.target.value)}
            disabled={sending}
            helperText="The notification will be delivered instantly to the student's in-app notification center."
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleCloseDialog} disabled={sending}>
            Cancel
          </Button>
          <Button
            variant="contained"
            endIcon={sending ? <CircularProgress size={16} /> : <SendIcon />}
            onClick={handleSendReminder}
            disabled={sending || !customMessage.trim()}
          >
            Dispatch Reminder
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
