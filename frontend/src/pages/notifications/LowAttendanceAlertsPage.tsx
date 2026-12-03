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
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import SendIcon from '@mui/icons-material/Send';
import RefreshIcon from '@mui/icons-material/Refresh';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { notificationApi } from '../../api/notificationApi';
import { LowAttendanceAlert } from '../../types/notification';

export const LowAttendanceAlertsPage: React.FC = () => {
  const [students, setStudents] = useState<LowAttendanceAlert[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Dialog state
  const [selectedStudent, setSelectedStudent] = useState<LowAttendanceAlert | null>(null);
  const [customMessage, setCustomMessage] = useState<string>('');
  const [sending, setSending] = useState<boolean>(false);

  const loadLowAttendanceStudents = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await notificationApi.getLowAttendanceStudents();
      setStudents(data || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load low attendance candidates.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLowAttendanceStudents();
  }, []);

  const handleOpenDialog = (item: LowAttendanceAlert) => {
    setSelectedStudent(item);
    setCustomMessage(
      `Dear ${item.studentName}, your current attendance is ${item.attendancePercentage}%, which is below the required institute threshold of ${item.minimumRequired}%. Please attend upcoming classes regularly to maintain exam and job-guarantee eligibility.`
    );
  };

  const handleCloseDialog = () => {
    setSelectedStudent(null);
    setCustomMessage('');
  };

  const handleSendAlert = async () => {
    if (!selectedStudent) return;
    setSending(true);
    setError(null);
    try {
      await notificationApi.sendLowAttendanceAlert(selectedStudent.studentId, customMessage);
      setSuccessMsg(`Attendance alert sent to ${selectedStudent.studentName} (${selectedStudent.studentCode}).`);
      handleCloseDialog();
      loadLowAttendanceStudents();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send attendance alert.');
    } finally {
      setSending(false);
    }
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1200, mx: 'auto' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" fontWeight={700} gutterBottom>
            Low Attendance Alerts
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Students whose attendance falls below the institute threshold. Send direct in-app warning alerts.
          </Typography>
        </Box>
        <Button
          startIcon={<RefreshIcon />}
          variant="outlined"
          onClick={loadLowAttendanceStudents}
          disabled={loading}
          sx={{ textTransform: 'none', fontWeight: 600 }}
        >
          Refresh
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
              Analyzing attendance records...
            </Typography>
          </Box>
        ) : students.length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <CheckCircleIcon sx={{ fontSize: 48, color: 'success.main', mb: 1.5 }} />
            <Typography variant="h6" fontWeight={600}>
              Excellent Attendance Across Batches!
            </Typography>
            <Typography variant="body2" color="text.secondary">
              No students are currently below the attendance threshold.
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
                  <TableCell sx={{ fontWeight: 700 }} align="center">Present / Total</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="center">Attendance %</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="center">Status</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="center">Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {students.map((item) => (
                  <TableRow key={item.studentId} hover>
                    <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
                      {item.studentCode}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>
                      {item.studentName}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={500}>
                        {item.courseName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {item.batchName}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Typography variant="body2" fontWeight={500}>
                        {item.totalPresent} / {item.totalPresent + item.totalAbsent}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        size="small"
                        label={`${item.attendancePercentage}%`}
                        color={item.attendancePercentage < 60 ? 'error' : 'warning'}
                        sx={{ fontWeight: 700 }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        size="small"
                        label={`Min ${item.minimumRequired}% Required`}
                        variant="outlined"
                        sx={{ fontSize: '0.7rem' }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Button
                        size="small"
                        variant="contained"
                        color="warning"
                        startIcon={<SendIcon />}
                        onClick={() => handleOpenDialog(item)}
                        sx={{ textTransform: 'none', fontWeight: 600 }}
                      >
                        Send Alert
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Dialog */}
      <Dialog open={Boolean(selectedStudent)} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
          <WarningAmberIcon color="warning" />
          Send Low Attendance Warning
        </DialogTitle>
        <DialogContent dividers>
          {selectedStudent && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="body2" color="text.secondary">
                Student: <strong>{selectedStudent.studentName}</strong> ({selectedStudent.studentCode})
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Current Attendance: <strong>{selectedStudent.attendancePercentage}%</strong> (Minimum Required: {selectedStudent.minimumRequired}%)
              </Typography>
            </Box>
          )}
          <TextField
            fullWidth
            multiline
            rows={4}
            label="Warning Message"
            value={customMessage}
            onChange={(e) => setCustomMessage(e.target.value)}
            disabled={sending}
            helperText="An in-app high-priority notification will be sent directly to the student."
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleCloseDialog} disabled={sending}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="warning"
            endIcon={sending ? <CircularProgress size={16} /> : <SendIcon />}
            onClick={handleSendAlert}
            disabled={sending || !customMessage.trim()}
          >
            Dispatch Warning
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
