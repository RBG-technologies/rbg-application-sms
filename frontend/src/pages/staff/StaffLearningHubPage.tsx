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
  Divider,
  FormControlLabel,
  Grid,
  MenuItem,
  Paper,
  Stack,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { staffPortalApi } from '../../api/materialApi';
import { courseApi } from '../../api/courseApi';
import { batchApi } from '../../api/batchApi';
import {
  AssignmentPortalItem,
  AssignmentSubmissionRow,
  ClassSession,
  SupportTicket,
  SupportTicketStatus,
} from '../../types/material';

export const StaffLearningHubPage: React.FC<{ initialTab?: number }> = ({ initialTab = 0 }) => {
  const [tab, setTab] = useState(initialTab);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const [courses, setCourses] = useState<Array<{ id: number; courseName: string }>>([]);
  const [batches, setBatches] = useState<Array<{ id: number; batchNumber: number; batchName: string; courseId: number }>>([]);

  // Classes
  const [classes, setClasses] = useState<ClassSession[]>([]);
  const [classOpen, setClassOpen] = useState(false);
  const [classForm, setClassForm] = useState({
    courseId: '' as number | '',
    batchId: '' as number | '',
    topic: '',
    description: '',
    sessionDate: '',
    startTime: '09:00',
    endTime: '11:00',
    trainerName: '',
    meetingUrl: '',
  });

  // Assignments
  const [assignments, setAssignments] = useState<AssignmentPortalItem[]>([]);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({
    assignmentName: '',
    description: '',
    courseId: '' as number | '',
    batchId: '' as number | '',
    dueDate: '',
    maxMarks: 100,
    allowSubmission: true,
    isPublished: true,
  });
  const [submissionsTarget, setSubmissionsTarget] = useState<AssignmentPortalItem | null>(null);
  const [submissions, setSubmissions] = useState<AssignmentSubmissionRow[]>([]);
  const [gradeTarget, setGradeTarget] = useState<AssignmentSubmissionRow | null>(null);
  const [gradeForm, setGradeForm] = useState({ marks: '', feedback: '' });

  // Support Tickets
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [ticketStatusFilter, setTicketStatusFilter] = useState<SupportTicketStatus | ''>('');
  const [ticketTarget, setTicketTarget] = useState<SupportTicket | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState<SupportTicketStatus>('IN_PROGRESS');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    Promise.all([courseApi.getActiveCourses(), batchApi.getBatches({ size: 200 })]).then(([c, b]) => {
      setCourses(Array.isArray(c) ? c : []);
      const batchList = Array.isArray(b) ? b : (b?.data?.content || b?.content || []);
      setBatches(Array.isArray(batchList) ? batchList : []);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    loadCurrentTab();
  }, [tab, ticketStatusFilter]);

  const loadCurrentTab = async () => {
    setLoading(true);
    try {
      if (tab === 0) setClasses(await staffPortalApi.listClasses());
      if (tab === 1) setAssignments(await staffPortalApi.listAssignments());
      if (tab === 2) {
        const res = await staffPortalApi.listTickets(ticketStatusFilter);
        setTickets(res.content || []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const handleCreateClass = async () => {
    if (!classForm.courseId || !classForm.batchId || !classForm.topic || !classForm.sessionDate) return;
    try {
      await staffPortalApi.createClassSession({
        ...classForm,
        courseId: Number(classForm.courseId),
        batchId: Number(classForm.batchId),
      });
      setClassOpen(false);
      setAlert({ type: 'success', msg: 'Live class scheduled and batch students notified.' });
      loadCurrentTab();
    } catch (err: any) {
      setAlert({ type: 'error', msg: err.response?.data?.message || 'Failed to schedule class.' });
    }
  };

  const handleCreateAssignment = async () => {
    if (!assignForm.courseId || !assignForm.batchId || !assignForm.assignmentName || !assignForm.dueDate) return;
    try {
      await staffPortalApi.createAssignment({
        ...assignForm,
        courseId: Number(assignForm.courseId),
        batchId: Number(assignForm.batchId),
      });
      setAssignOpen(false);
      setAlert({ type: 'success', msg: 'Assignment published and students notified.' });
      loadCurrentTab();
    } catch (err: any) {
      setAlert({ type: 'error', msg: err.response?.data?.message || 'Failed to create assignment.' });
    }
  };

  const handleViewSubmissions = async (a: AssignmentPortalItem) => {
    setSubmissionsTarget(a);
    setSubmissions(await staffPortalApi.getSubmissions(a.id));
  };

  const handleGradeSubmit = async () => {
    if (!gradeTarget) return;
    await staffPortalApi.gradeSubmission(gradeTarget.submissionId, Number(gradeForm.marks), gradeForm.feedback);
    setGradeTarget(null);
    if (submissionsTarget) {
      setSubmissions(await staffPortalApi.getSubmissions(submissionsTarget.id));
    }
    setAlert({ type: 'success', msg: 'Marks and feedback published.' });
  };

  const handleReplyTicket = async () => {
    if (!ticketTarget || !replyText.trim()) return;
    const updated = await staffPortalApi.replyToTicket(ticketTarget.id, replyText, replyStatus);
    setTicketTarget(updated);
    setReplyText('');
    loadCurrentTab();
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)" gutterBottom>
        Classes, Assignments & Support Desk
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Schedule batch class sessions, publish coursework assignments, and answer student support requests.
      </Typography>

      {alert && <Alert severity={alert.type} sx={{ mb: 2 }} onClose={() => setAlert(null)}>{alert.msg}</Alert>}

      <Paper elevation={0} sx={{ borderRadius: 2.5, border: '1px solid var(--rbg-border)' }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto" sx={{ borderBottom: '1px solid var(--rbg-border)', px: 2 }}>
          <Tab label="Upcoming Batch Classes" sx={{ textTransform: 'none', fontWeight: 600 }} />
          <Tab label="Assignments & Grading" sx={{ textTransform: 'none', fontWeight: 600 }} />
          <Tab label="Student Support Desk" sx={{ textTransform: 'none', fontWeight: 600 }} />
        </Tabs>

        {loading ? (
          <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box>
        ) : tab === 0 ? (
          <Box sx={{ p: 2.5 }}>
            <Stack direction="row" justifyContent="flex-end" mb={2}>
              <Button variant="contained" startIcon={<AddIcon />} onClick={() => setClassOpen(true)} sx={{ bgcolor: '#1e40af', textTransform: 'none' }}>
                Schedule Class
              </Button>
            </Stack>
            <TableContainer>
              <Table size="small">
                <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Topic</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Batch</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Date & Time</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Trainer</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {classes.length === 0 ? (
                    <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}>No class sessions scheduled yet.</TableCell></TableRow>
                  ) : classes.map((c) => (
                    <TableRow key={c.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700}>{c.topic}</Typography>
                        {c.meetingUrl && <Typography variant="caption" color="primary">{c.meetingUrl}</Typography>}
                      </TableCell>
                      <TableCell>#{c.batchNumber} {c.batchName}</TableCell>
                      <TableCell>{c.sessionDate} · {c.startTime} - {c.endTime}</TableCell>
                      <TableCell>{c.trainerName || '-'}</TableCell>
                      <TableCell><Chip size="small" label={c.status} color={c.status === 'CANCELLED' ? 'default' : 'success'} /></TableCell>
                      <TableCell align="right">
                        {c.status !== 'CANCELLED' && (
                          <Button size="small" color="error" startIcon={<DeleteOutlineIcon />} onClick={() => staffPortalApi.cancelClassSession(c.id).then(loadCurrentTab)}>
                            Cancel
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        ) : tab === 1 ? (
          <Box sx={{ p: 2.5 }}>
            <Stack direction="row" justifyContent="flex-end" mb={2}>
              <Button variant="contained" startIcon={<AddIcon />} onClick={() => setAssignOpen(true)} sx={{ bgcolor: '#1e40af', textTransform: 'none' }}>
                New Assignment
              </Button>
            </Stack>
            <TableContainer>
              <Table size="small">
                <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Assignment</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Batch</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Due Date</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Max Marks</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Submissions</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {assignments.length === 0 ? (
                    <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}>No assignments created yet.</TableCell></TableRow>
                  ) : assignments.map((a) => (
                    <TableRow key={a.id} hover>
                      <TableCell><Typography variant="body2" fontWeight={700}>{a.assignmentName}</Typography></TableCell>
                      <TableCell>#{a.batchNumber} {a.batchName}</TableCell>
                      <TableCell>{a.dueDate}</TableCell>
                      <TableCell>{a.maxMarks}</TableCell>
                      <TableCell>{a.totalSubmissions || 0}</TableCell>
                      <TableCell align="right">
                        <Button size="small" onClick={() => handleViewSubmissions(a)}>Review Submissions</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        ) : (
          <Box sx={{ p: 2.5 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={1.5} mb={2.5}>
              <TextField
                select
                size="small"
                label="Filter by Status"
                value={ticketStatusFilter}
                onChange={(e) => setTicketStatusFilter(e.target.value as SupportTicketStatus | '')}
                sx={{ minWidth: 200 }}
              >
                <MenuItem value="">All Tickets</MenuItem>
                <MenuItem value="OPEN">OPEN</MenuItem>
                <MenuItem value="IN_PROGRESS">IN_PROGRESS</MenuItem>
                <MenuItem value="RESOLVED">RESOLVED</MenuItem>
                <MenuItem value="CLOSED">CLOSED</MenuItem>
              </TextField>
              <Button variant="outlined" size="small" onClick={loadCurrentTab} sx={{ textTransform: 'none', fontWeight: 600 }}>
                Refresh Tickets
              </Button>
            </Stack>
            <Grid container spacing={2}>
              {tickets.length === 0 ? (
                <Grid item xs={12}><Typography textAlign="center" py={4} color="text.secondary">No student support tickets yet.</Typography></Grid>
              ) : tickets.map((t) => (
                <Grid item xs={12} md={6} key={t.id}>
                  <Card variant="outlined" sx={{ borderRadius: 2 }}>
                    <CardContent>
                      <Stack direction="row" justifyContent="space-between" mb={1}>
                        <Chip size="small" label={t.ticketNumber} />
                        <Chip size="small" label={t.status} color={t.status === 'RESOLVED' ? 'success' : 'warning'} />
                      </Stack>
                      <Typography variant="subtitle1" fontWeight={700}>{t.subject}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {t.studentName} ({t.studentCode}) · {t.category}
                      </Typography>
                      <Typography variant="body2" sx={{ mt: 1, mb: 1.5 }}>{t.description}</Typography>
                      <Button size="small" variant="outlined" onClick={() => { setTicketTarget(t); setReplyStatus(t.status === 'OPEN' ? 'IN_PROGRESS' : t.status); }}>
                        View & Reply ({t.replies?.length || 0})
                      </Button>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        )}
      </Paper>

      {/* Schedule Class Modal */}
      <Dialog open={classOpen} onClose={() => setClassOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={700}>Schedule Live Class</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} mt={0.5}>
            <TextField select fullWidth size="small" label="Course *" value={classForm.courseId} onChange={(e) => setClassForm({ ...classForm, courseId: Number(e.target.value) })}>
              {courses.map((c) => <MenuItem key={c.id} value={c.id}>{c.courseName}</MenuItem>)}
            </TextField>
            <TextField select fullWidth size="small" label="Batch *" value={classForm.batchId} onChange={(e) => setClassForm({ ...classForm, batchId: Number(e.target.value) })}>
              {batches.map((b) => <MenuItem key={b.id} value={b.id}>#{b.batchNumber} - {b.batchName}</MenuItem>)}
            </TextField>
            <TextField fullWidth size="small" label="Class Topic *" value={classForm.topic} onChange={(e) => setClassForm({ ...classForm, topic: e.target.value })} />
            <Stack direction="row" spacing={2}>
              <TextField fullWidth size="small" type="date" label="Date *" InputLabelProps={{ shrink: true }} value={classForm.sessionDate} onChange={(e) => setClassForm({ ...classForm, sessionDate: e.target.value })} />
              <TextField fullWidth size="small" label="Start Time" value={classForm.startTime} onChange={(e) => setClassForm({ ...classForm, startTime: e.target.value })} />
              <TextField fullWidth size="small" label="End Time" value={classForm.endTime} onChange={(e) => setClassForm({ ...classForm, endTime: e.target.value })} />
            </Stack>
            <TextField fullWidth size="small" label="Trainer Name" value={classForm.trainerName} onChange={(e) => setClassForm({ ...classForm, trainerName: e.target.value })} />
            <TextField fullWidth size="small" label="Meeting Link (Optional)" value={classForm.meetingUrl} onChange={(e) => setClassForm({ ...classForm, meetingUrl: e.target.value })} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setClassOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreateClass} sx={{ bgcolor: '#1e40af' }}>Schedule</Button>
        </DialogActions>
      </Dialog>

      {/* New Assignment Modal */}
      <Dialog open={assignOpen} onClose={() => setAssignOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={700}>Create Coursework Assignment</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} mt={0.5}>
            <TextField select fullWidth size="small" label="Course *" value={assignForm.courseId} onChange={(e) => setAssignForm({ ...assignForm, courseId: Number(e.target.value) })}>
              {courses.map((c) => <MenuItem key={c.id} value={c.id}>{c.courseName}</MenuItem>)}
            </TextField>
            <TextField select fullWidth size="small" label="Batch *" value={assignForm.batchId} onChange={(e) => setAssignForm({ ...assignForm, batchId: Number(e.target.value) })}>
              {batches.map((b) => <MenuItem key={b.id} value={b.id}>#{b.batchNumber} - {b.batchName}</MenuItem>)}
            </TextField>
            <TextField fullWidth size="small" label="Assignment Title *" value={assignForm.assignmentName} onChange={(e) => setAssignForm({ ...assignForm, assignmentName: e.target.value })} />
            <TextField fullWidth multiline rows={2} size="small" label="Instructions / Description" value={assignForm.description} onChange={(e) => setAssignForm({ ...assignForm, description: e.target.value })} />
            <Stack direction="row" spacing={2}>
              <TextField fullWidth size="small" type="date" label="Due Date *" InputLabelProps={{ shrink: true }} value={assignForm.dueDate} onChange={(e) => setAssignForm({ ...assignForm, dueDate: e.target.value })} />
              <TextField fullWidth size="small" type="number" label="Max Marks" value={assignForm.maxMarks} onChange={(e) => setAssignForm({ ...assignForm, maxMarks: Number(e.target.value) })} />
            </Stack>
            <FormControlLabel control={<Switch checked={assignForm.allowSubmission} onChange={(e) => setAssignForm({ ...assignForm, allowSubmission: e.target.checked })} />} label="Allow student submission" />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAssignOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreateAssignment} sx={{ bgcolor: '#1e40af' }}>Publish Assignment</Button>
        </DialogActions>
      </Dialog>

      {/* Submissions Dialog */}
      <Dialog open={Boolean(submissionsTarget)} onClose={() => setSubmissionsTarget(null)} maxWidth="md" fullWidth>
        <DialogTitle fontWeight={700}>Submissions — {submissionsTarget?.assignmentName}</DialogTitle>
        <DialogContent dividers>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Student</TableCell>
                <TableCell>Submitted</TableCell>
                <TableCell>Notes / URL</TableCell>
                <TableCell>Marks</TableCell>
                <TableCell align="right">Grade</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {submissions.length === 0 ? (
                <TableRow><TableCell colSpan={5} align="center">No student submissions yet.</TableCell></TableRow>
              ) : submissions.map((s) => (
                <TableRow key={s.submissionId}>
                  <TableCell>{s.studentName} ({s.studentCode})</TableCell>
                  <TableCell>{s.submissionDate ? new Date(s.submissionDate).toLocaleString() : '-'}</TableCell>
                  <TableCell>{s.submissionText || s.submissionUrl || '-'}</TableCell>
                  <TableCell>{s.marks != null ? s.marks : s.status}</TableCell>
                  <TableCell align="right">
                    <Button size="small" onClick={() => { setGradeTarget(s); setGradeForm({ marks: String(s.marks ?? ''), feedback: s.feedback || '' }); }}>
                      Grade
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DialogContent>
        <DialogActions><Button onClick={() => setSubmissionsTarget(null)}>Close</Button></DialogActions>
      </Dialog>

      {/* Grade Modal */}
      <Dialog open={Boolean(gradeTarget)} onClose={() => setGradeTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle fontWeight={700}>Grade {gradeTarget?.studentName}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} mt={0.5}>
            <TextField fullWidth size="small" type="number" label="Marks" value={gradeForm.marks} onChange={(e) => setGradeForm({ ...gradeForm, marks: e.target.value })} />
            <TextField fullWidth multiline rows={2} size="small" label="Feedback" value={gradeForm.feedback} onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setGradeTarget(null)}>Cancel</Button>
          <Button variant="contained" onClick={handleGradeSubmit} sx={{ bgcolor: '#1e40af' }}>Save Marks</Button>
        </DialogActions>
      </Dialog>

      {/* Support Ticket Reply Dialog */}
      <Dialog open={Boolean(ticketTarget)} onClose={() => setTicketTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={700}>{ticketTarget?.ticketNumber} — {ticketTarget?.subject}</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" mb={2}>{ticketTarget?.description}</Typography>
          <Divider sx={{ mb: 2 }} />
          <Stack spacing={1.5} mb={2}>
            {ticketTarget?.replies?.map((r) => (
              <Paper key={r.id} variant="outlined" sx={{ p: 1.5, bgcolor: r.responderRole === 'STUDENT' ? '#f8fafc' : '#eff6ff' }}>
                <Typography variant="caption" fontWeight={700}>{r.responderName} ({r.responderRole})</Typography>
                <Typography variant="body2">{r.message}</Typography>
              </Paper>
            ))}
          </Stack>
          <Stack spacing={1.5}>
            <TextField select fullWidth size="small" label="Ticket Status" value={replyStatus} onChange={(e) => setReplyStatus(e.target.value as SupportTicketStatus)}>
              {['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'].map((st) => <MenuItem key={st} value={st}>{st}</MenuItem>)}
            </TextField>
            <TextField fullWidth multiline rows={2} size="small" label="Your Response" value={replyText} onChange={(e) => setReplyText(e.target.value)} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTicketTarget(null)}>Close</Button>
          <Button variant="contained" onClick={handleReplyTicket} sx={{ bgcolor: '#1e40af' }}>Send Reply</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
