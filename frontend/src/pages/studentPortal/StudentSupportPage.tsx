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
  Grid,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SendIcon from '@mui/icons-material/Send';
import { studentPortalApi } from '../../api/materialApi';
import { SupportTicket, SupportTicketCategory } from '../../types/material';

export const StudentSupportPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    category: 'DOUBT' as SupportTicketCategory,
    subject: '',
    description: '',
    priority: 'NORMAL',
  });
  const [activeTicket, setActiveTicket] = useState<SupportTicket | null>(null);
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    loadTickets();
  }, []);

  const loadTickets = async () => {
    setLoading(true);
    try {
      setTickets(await studentPortalApi.getMyTickets());
    } catch (err: any) {
      setAlert({ type: 'error', msg: err.response?.data?.message || 'Unable to load support requests.' });
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!form.subject.trim() || !form.description.trim()) {
      setAlert({ type: 'error', msg: 'Subject and description are required.' });
      return;
    }
    try {
      await studentPortalApi.createTicket(form);
      setCreateOpen(false);
      setForm({ category: 'DOUBT', subject: '', description: '', priority: 'NORMAL' });
      setAlert({ type: 'success', msg: 'Support request submitted.' });
      loadTickets();
    } catch (err: any) {
      setAlert({ type: 'error', msg: err.response?.data?.message || 'Failed to submit ticket.' });
    }
  };

  const handleReply = async () => {
    if (!activeTicket || !replyText.trim()) return;
    const updated = await studentPortalApi.replyToMyTicket(activeTicket.id, replyText);
    setActiveTicket(updated);
    setReplyText('');
    loadTickets();
  };

  return (
    <Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={2} mb={3}>
        <Box>
          <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)">
            Help & Student Support
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Raise a subject doubt or support request and track responses from trainers and administrators.
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreateOpen(true)} sx={{ bgcolor: '#1e40af', textTransform: 'none', fontWeight: 600 }}>
          Raise a Doubt / Request
        </Button>
      </Stack>

      {alert && <Alert severity={alert.type} sx={{ mb: 2.5 }} onClose={() => setAlert(null)}>{alert.msg}</Alert>}

      {loading ? (
        <Box sx={{ py: 6, textAlign: 'center' }}><CircularProgress /></Box>
      ) : tickets.length === 0 ? (
        <Card elevation={0} sx={{ p: 4, border: '1px solid var(--rbg-border)', borderRadius: 2.5, textAlign: 'center' }}>
          <Typography color="text.secondary">No support requests submitted yet.</Typography>
        </Card>
      ) : (
        <Grid container spacing={2.5}>
          {tickets.map((t) => (
            <Grid item xs={12} md={6} key={t.id}>
              <Card elevation={0} sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2.5, height: '100%' }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Stack direction="row" justifyContent="space-between" mb={1}>
                    <Chip size="small" label={`${t.ticketNumber} · ${t.category}`} variant="outlined" />
                    <Chip
                      size="small"
                      label={t.status}
                      color={t.status === 'RESOLVED' ? 'success' : t.status === 'IN_PROGRESS' ? 'info' : 'warning'}
                    />
                  </Stack>
                  <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)">{t.subject}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1, mb: 2 }}>{t.description}</Typography>
                  <Button size="small" variant="outlined" onClick={() => setActiveTicket(t)} sx={{ textTransform: 'none' }}>
                    View Conversation ({t.replies?.length || 0} replies)
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* New Ticket Dialog */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={700}>Raise a Doubt or Support Request</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} mt={0.5}>
            <TextField select fullWidth size="small" label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as SupportTicketCategory })}>
              {['DOUBT', 'MATERIAL', 'ATTENDANCE', 'EXAM', 'FEE', 'TECHNICAL', 'OTHER'].map((c) => (
                <MenuItem key={c} value={c}>{c}</MenuItem>
              ))}
            </TextField>
            <TextField fullWidth size="small" label="Subject *" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
            <TextField fullWidth multiline rows={4} size="small" label="Describe your question or issue *" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreate} sx={{ bgcolor: '#1e40af' }}>Submit Request</Button>
        </DialogActions>
      </Dialog>

      {/* Ticket Thread Dialog */}
      <Dialog open={Boolean(activeTicket)} onClose={() => setActiveTicket(null)} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={700}>{activeTicket?.ticketNumber} — {activeTicket?.subject}</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" mb={2}>{activeTicket?.description}</Typography>
          <Divider sx={{ mb: 2 }} />
          <Stack spacing={1.5} mb={2}>
            {activeTicket?.replies?.length === 0 ? (
              <Typography variant="caption" color="text.secondary">Waiting for trainer/administrator response.</Typography>
            ) : activeTicket?.replies?.map((r) => (
              <Paper key={r.id} variant="outlined" sx={{ p: 1.5, bgcolor: r.responderRole === 'STUDENT' ? '#f8fafc' : '#eff6ff' }}>
                <Typography variant="caption" fontWeight={700}>{r.responderName} ({r.responderRole}) · {new Date(r.createdAt).toLocaleString()}</Typography>
                <Typography variant="body2">{r.message}</Typography>
              </Paper>
            ))}
          </Stack>
          <Stack direction="row" spacing={1}>
            <TextField fullWidth size="small" placeholder="Write a follow-up message..." value={replyText} onChange={(e) => setReplyText(e.target.value)} />
            <Button variant="contained" endIcon={<SendIcon />} onClick={handleReply} sx={{ bgcolor: '#1e40af' }}>Send</Button>
          </Stack>
        </DialogContent>
        <DialogActions><Button onClick={() => setActiveTicket(null)}>Close</Button></DialogActions>
      </Dialog>
    </Box>
  );
};

