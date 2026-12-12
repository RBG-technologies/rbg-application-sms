import React, { useEffect, useState, useCallback } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
  Alert,
  CircularProgress,
} from '@mui/material';
import AddCommentIcon from '@mui/icons-material/AddComment';
import EventNoteIcon from '@mui/icons-material/EventNote';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { followUpApi } from '../../api/followUpApi';
import {
  FollowUpPurpose,
  NoteType,
  StudentFollowUp,
  StudentNote,
} from '../../types/followup';

interface Props {
  studentId: number;
}

const PURPOSES: { value: FollowUpPurpose; label: string }[] = [
  { value: 'COURSE_INQUIRY', label: 'Course Inquiry' },
  { value: 'FEE_FOLLOWUP', label: 'Fee Payment Follow-up' },
  { value: 'ATTENDANCE_FOLLOWUP', label: 'Low Attendance Follow-up' },
  { value: 'PLACEMENT_FOLLOWUP', label: 'Placement / Interview Follow-up' },
  { value: 'JOB_GUARANTEE_FOLLOWUP', label: 'Job Guarantee Status Follow-up' },
  { value: 'GENERAL_COUNSELLING', label: 'Academic / Personal Counselling' },
  { value: 'OTHER', label: 'Other' },
];

export const StudentFollowUpsTab: React.FC<Props> = ({ studentId }) => {
  const [notes, setNotes] = useState<StudentNote[]>([]);
  const [followUps, setFollowUps] = useState<StudentFollowUp[]>([]);
  const [loading, setLoading] = useState(true);
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // New Note state
  const [newNoteText, setNewNoteText] = useState('');
  const [newNoteType, setNewNoteType] = useState<NoteType>('GENERAL');
  const [savingNote, setSavingNote] = useState(false);

  // Schedule Follow-up modal
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [savingFollowUp, setSavingFollowUp] = useState(false);
  const [followUpDate, setFollowUpDate] = useState(
    new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]
  );
  const [followUpPurpose, setFollowUpPurpose] = useState<FollowUpPurpose>('FEE_FOLLOWUP');
  const [followUpNotes, setFollowUpNotes] = useState('');

  // Complete Follow-up resolution modal
  const [resolveOpen, setResolveOpen] = useState(false);
  const [selectedFollowUp, setSelectedFollowUp] = useState<StudentFollowUp | null>(null);
  const [resolutionText, setResolutionText] = useState('');
  const [resolving, setResolving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [notesData, followUpsData] = await Promise.all([
        followUpApi.getStudentNotes(studentId),
        followUpApi.getStudentFollowUps(studentId),
      ]);
      setNotes(notesData);
      setFollowUps(followUpsData);
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: err.response?.data?.message || 'Failed to load follow-up data.' });
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateNote = async () => {
    if (!newNoteText.trim()) return;
    try {
      setSavingNote(true);
      await followUpApi.createNote(studentId, {
        note: newNoteText.trim(),
        noteType: newNoteType,
      });
      setNewNoteText('');
      setAlertMsg({ type: 'success', message: 'Internal note recorded.' });
      loadData();
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: err.response?.data?.message || 'Failed to save note.' });
    } finally {
      setSavingNote(false);
    }
  };

  const handleScheduleFollowUp = async () => {
    if (!followUpDate) return;
    try {
      setSavingFollowUp(true);
      await followUpApi.createFollowUp(studentId, {
        dueDate: followUpDate,
        purpose: followUpPurpose,
        notes: followUpNotes.trim() || undefined,
      });
      setScheduleOpen(false);
      setFollowUpNotes('');
      setAlertMsg({ type: 'success', message: 'Follow-up scheduled.' });
      loadData();
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: err.response?.data?.message || 'Failed to schedule follow-up.' });
    } finally {
      setSavingFollowUp(false);
    }
  };

  const handleResolveFollowUp = async () => {
    if (!selectedFollowUp) return;
    try {
      setResolving(true);
      await followUpApi.updateFollowUpStatus(selectedFollowUp.id, {
        status: 'COMPLETED',
        resolutionNotes: resolutionText.trim() || undefined,
      });
      setResolveOpen(false);
      setSelectedFollowUp(null);
      setResolutionText('');
      setAlertMsg({ type: 'success', message: 'Follow-up marked as completed.' });
      loadData();
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: err.response?.data?.message || 'Failed to update follow-up.' });
    } finally {
      setResolving(false);
    }
  };

  return (
    <Grid container spacing={3}>
      {alertMsg && (
        <Grid item xs={12}>
          <Alert severity={alertMsg.type} onClose={() => setAlertMsg(null)} sx={{ borderRadius: 2 }}>
            {alertMsg.message}
          </Alert>
        </Grid>
      )}

      {/* Left Column: Staff Internal Notes */}
      <Grid item xs={12} md={6}>
        <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)', height: '100%' }}>
          <CardContent sx={{ p: 3 }}>
            <Stack direction="row" spacing={1.5} alignItems="center" mb={1}>
              <LockOutlinedIcon sx={{ color: '#6366f1' }} />
              <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)">
                Internal Staff Notes
              </Typography>
            </Stack>
            <Typography variant="body2" color="text.secondary" mb={2.5}>
              Confidential notes accessible only by authorized institute counsellors, trainers, and administrators.
            </Typography>

            {/* Note input box */}
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: 'var(--rbg-bg-subtle)', mb: 3 }}>
              <TextField
                multiline
                rows={3}
                fullWidth
                placeholder="Write an internal counselling or performance note..."
                value={newNoteText}
                onChange={(e) => setNewNoteText(e.target.value)}
                sx={{ bgcolor: 'var(--rbg-bg-surface)', borderRadius: 1 }}
              />
              <Stack direction="row" justifyContent="space-between" alignItems="center" mt={2}>
                <TextField
                  select
                  size="small"
                  label="Category"
                  value={newNoteType}
                  onChange={(e) => setNewNoteType(e.target.value as NoteType)}
                  sx={{ width: 180, bgcolor: 'var(--rbg-bg-surface)' }}
                >
                  <MenuItem value="COUNSELLING">Counselling</MenuItem>
                  <MenuItem value="TRAINING">Training & Academics</MenuItem>
                  <MenuItem value="ADMINISTRATIVE">Administrative</MenuItem>
                  <MenuItem value="GENERAL">General Note</MenuItem>
                </TextField>

                <Button
                  variant="contained"
                  startIcon={<AddCommentIcon />}
                  onClick={handleCreateNote}
                  disabled={!newNoteText.trim() || savingNote}
                  sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2 }}
                >
                  {savingNote ? 'Saving...' : 'Add Note'}
                </Button>
              </Stack>
            </Paper>

            {/* Notes List */}
            {loading ? (
              <Box display="flex" justifyContent="center" py={4}><CircularProgress size={28} /></Box>
            ) : notes.length === 0 ? (
              <Typography variant="body2" color="text.secondary" textAlign="center" py={3}>
                No internal notes recorded yet.
              </Typography>
            ) : (
              <Stack spacing={2} sx={{ maxHeight: 420, overflowY: 'auto' }}>
                {notes.map((n) => (
                  <Paper key={n.id} variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: 'var(--rbg-bg-surface)' }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                      <Chip
                        label={n.noteType}
                        size="small"
                        color={n.noteType === 'COUNSELLING' ? 'primary' : n.noteType === 'TRAINING' ? 'info' : 'default'}
                        sx={{ fontWeight: 700, fontSize: '0.7rem' }}
                      />
                      <Typography variant="caption" color="text.secondary">
                        {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                      </Typography>
                    </Stack>
                    <Typography variant="body2" color="var(--rbg-text-heading)" sx={{ whiteSpace: 'pre-wrap' }}>
                      {n.note}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block" mt={1}>
                      By: <strong>{n.createdByName}</strong>
                    </Typography>
                  </Paper>
                ))}
              </Stack>
            )}
          </CardContent>
        </Card>
      </Grid>

      {/* Right Column: Scheduled Follow-ups */}
      <Grid item xs={12} md={6}>
        <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)', height: '100%' }}>
          <CardContent sx={{ p: 3 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <EventNoteIcon sx={{ color: 'var(--rbg-text-accent)' }} />
                <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)">
                  Follow-up Tracker
                </Typography>
              </Stack>
              <Button
                variant="outlined"
                startIcon={<EventNoteIcon />}
                onClick={() => setScheduleOpen(true)}
                size="small"
                sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2 }}
              >
                Schedule Follow-up
              </Button>
            </Stack>
            <Typography variant="body2" color="text.secondary" mb={2.5}>
              Monitor scheduled calls, fee reminders, and placement counselling check-ins.
            </Typography>

            {/* Follow-ups List */}
            {loading ? (
              <Box display="flex" justifyContent="center" py={4}><CircularProgress size={28} /></Box>
            ) : followUps.length === 0 ? (
              <Typography variant="body2" color="text.secondary" textAlign="center" py={5}>
                No follow-ups currently scheduled for this student.
              </Typography>
            ) : (
              <Stack spacing={2} sx={{ maxHeight: 520, overflowY: 'auto' }}>
                {followUps.map((f) => {
                  const isPending = f.status === 'PENDING';
                  return (
                    <Paper
                      key={f.id}
                      variant="outlined"
                      sx={{
                        p: 2,
                        borderRadius: 2,
                        borderColor: f.isOverdue ? '#fca5a5' : '#e2e8f0',
                        bgcolor: f.isOverdue ? '#fff5f5' : '#ffffff',
                      }}
                    >
                      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Chip
                            label={f.purpose.replace(/_/g, ' ')}
                            size="small"
                            color={f.isOverdue ? 'error' : 'primary'}
                            sx={{ fontWeight: 600, fontSize: '0.75rem' }}
                          />
                          {f.isOverdue && (
                            <Chip
                              icon={<WarningAmberIcon />}
                              label="OVERDUE"
                              size="small"
                              color="error"
                              variant="outlined"
                              sx={{ fontWeight: 700, fontSize: '0.7rem' }}
                            />
                          )}
                        </Stack>
                        <Chip
                          icon={f.status === 'COMPLETED' ? <CheckCircleIcon /> : <PendingActionsIcon />}
                          label={f.status}
                          size="small"
                          color={f.status === 'COMPLETED' ? 'success' : 'warning'}
                          sx={{ fontWeight: 700 }}
                        />
                      </Stack>

                      <Typography variant="body2" color="var(--rbg-text-heading)" fontWeight={600} mt={1}>
                        Due Date: {new Date(f.dueDate).toLocaleDateString()}
                      </Typography>

                      {f.notes && (
                        <Typography variant="body2" color="text.secondary" mt={0.5} sx={{ whiteSpace: 'pre-wrap' }}>
                          {f.notes}
                        </Typography>
                      )}

                      <Stack direction="row" justifyContent="space-between" alignItems="center" mt={1.5}>
                        <Typography variant="caption" color="text.secondary">
                          Assigned: <strong>{f.assignedToName}</strong> | By: {f.createdByName}
                        </Typography>
                        {isPending && (
                          <Button
                            size="small"
                            variant="outlined"
                            color="success"
                            onClick={() => {
                              setSelectedFollowUp(f);
                              setResolveOpen(true);
                            }}
                            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 1.5 }}
                          >
                            Mark Completed
                          </Button>
                        )}
                      </Stack>
                    </Paper>
                  );
                })}
              </Stack>
            )}
          </CardContent>
        </Card>
      </Grid>

      {/* Schedule Follow-up Dialog */}
      <Dialog open={scheduleOpen} onClose={() => setScheduleOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Schedule Student Follow-up</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} mt={1}>
            <TextField
              label="Due Date *"
              type="date"
              value={followUpDate}
              onChange={(e) => setFollowUpDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              fullWidth
            />
            <TextField
              select
              label="Purpose *"
              value={followUpPurpose}
              onChange={(e) => setFollowUpPurpose(e.target.value as FollowUpPurpose)}
              fullWidth
            >
              {PURPOSES.map((p) => (
                <MenuItem key={p.value} value={p.value}>
                  {p.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              multiline
              rows={3}
              label="Context & Instructions (Optional)"
              placeholder="e.g. Call student to discuss attendance shortfall and test schedule..."
              value={followUpNotes}
              onChange={(e) => setFollowUpNotes(e.target.value)}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setScheduleOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleScheduleFollowUp}
            disabled={savingFollowUp || !followUpDate}
          >
            {savingFollowUp ? 'Scheduling...' : 'Save Follow-up'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Resolution Dialog */}
      <Dialog open={resolveOpen} onClose={() => setResolveOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Mark Follow-up as Completed</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} mt={1}>
            <Typography variant="body2" color="text.secondary">
              Record an outcome or resolution notes from this interaction.
            </Typography>
            <TextField
              multiline
              rows={3}
              label="Resolution Note"
              placeholder="e.g. Spoke with student. Agreed to submit assignment by Monday."
              value={resolutionText}
              onChange={(e) => setResolutionText(e.target.value)}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setResolveOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="success"
            onClick={handleResolveFollowUp}
            disabled={resolving}
          >
            {resolving ? 'Completing...' : 'Confirm Resolution'}
          </Button>
        </DialogActions>
      </Dialog>
    </Grid>
  );
};
