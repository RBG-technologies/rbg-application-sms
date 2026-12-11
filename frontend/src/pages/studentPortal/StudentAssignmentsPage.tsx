import React, { useEffect, useState } from 'react';
import {
  Alert,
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
  Grid,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { studentPortalApi } from '../../api/materialApi';
import { AssignmentPortalItem } from '../../types/material';

export const StudentAssignmentsPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [assignments, setAssignments] = useState<AssignmentPortalItem[]>([]);
  const [submitTarget, setSubmitTarget] = useState<AssignmentPortalItem | null>(null);
  const [submissionText, setSubmissionText] = useState('');
  const [submissionUrl, setSubmissionUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadAssignments();
  }, []);

  const loadAssignments = async () => {
    setLoading(true);
    try {
      setAssignments(await studentPortalApi.getMyAssignments());
    } catch (err: any) {
      setAlert({ type: 'error', msg: err.response?.data?.message || 'Unable to load assignments.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!submitTarget) return;
    setSubmitting(true);
    try {
      await studentPortalApi.submitAssignment(submitTarget.id, { submissionText, submissionUrl });
      setAlert({ type: 'success', msg: 'Assignment submitted successfully.' });
      setSubmitTarget(null);
      loadAssignments();
    } catch (err: any) {
      setAlert({ type: 'error', msg: err.response?.data?.message || 'Submission failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)" gutterBottom>
        My Assignments
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        View assigned tasks, deadlines, submit your work, and inspect published grades and trainer feedback.
      </Typography>

      {alert && <Alert severity={alert.type} sx={{ mb: 2.5 }} onClose={() => setAlert(null)}>{alert.msg}</Alert>}

      {loading ? (
        <Box sx={{ py: 6, textAlign: 'center' }}><CircularProgress /></Box>
      ) : assignments.length === 0 ? (
        <Card elevation={0} sx={{ p: 4, border: '1px solid var(--rbg-border)', borderRadius: 2.5, textAlign: 'center' }}>
          <Typography color="text.secondary">No assignments published for your batch yet.</Typography>
        </Card>
      ) : (
        <Grid container spacing={2.5}>
          {assignments.map((a) => (
            <Grid item xs={12} md={6} key={a.id}>
              <Card elevation={0} sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2.5, height: '100%' }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start" mb={1}>
                    <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)">{a.assignmentName}</Typography>
                    <Chip
                      size="small"
                      label={a.submissionStatus || 'PENDING'}
                      color={
                        a.submissionStatus === 'EVALUATED' ? 'success'
                          : a.submissionStatus === 'SUBMITTED' ? 'info'
                            : a.submissionStatus === 'LATE' ? 'warning' : 'default'
                      }
                    />
                  </Stack>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                    Due Date: {a.dueDate} · Max Marks: {a.maxMarks}
                  </Typography>
                  {a.description && <Typography variant="body2" color="var(--rbg-text-secondary)" mb={2}>{a.description}</Typography>}

                  {a.marks != null && (
                    <Alert severity="success" sx={{ mb: 2 }}>
                      <strong>Score: {a.marks} / {a.maxMarks}</strong>
                      {a.feedback ? ` — Feedback: ${a.feedback}` : ''}
                    </Alert>
                  )}

                  {a.allowSubmission && a.submissionStatus !== 'EVALUATED' && (
                    <Button
                      variant={a.submissionStatus === 'PENDING' ? 'contained' : 'outlined'}
                      startIcon={<UploadFileIcon />}
                      onClick={() => {
                        setSubmitTarget(a);
                        setSubmissionText(a.submissionText || '');
                        setSubmissionUrl(a.submissionUrl || '');
                      }}
                      sx={{ textTransform: 'none', fontWeight: 600, ...(a.submissionStatus === 'PENDING' ? { bgcolor: '#1e40af' } : {}) }}
                    >
                      {a.submissionStatus === 'PENDING' ? 'Submit Assignment' : 'Update Submission'}
                    </Button>
                  )}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={Boolean(submitTarget)} onClose={() => setSubmitTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={700}>Submit: {submitTarget?.assignmentName}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} mt={0.5}>
            <TextField
              fullWidth
              multiline
              rows={4}
              label="Solution Notes / Explanation"
              value={submissionText}
              onChange={(e) => setSubmissionText(e.target.value)}
            />
            <TextField
              fullWidth
              label="Reference / Repository Link (Optional)"
              placeholder="https://..."
              value={submissionUrl}
              onChange={(e) => setSubmissionUrl(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSubmitTarget(null)}>Cancel</Button>
          <Button variant="contained" disabled={submitting} onClick={handleSubmit} sx={{ bgcolor: '#1e40af' }}>
            {submitting ? 'Submitting...' : 'Submit'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

