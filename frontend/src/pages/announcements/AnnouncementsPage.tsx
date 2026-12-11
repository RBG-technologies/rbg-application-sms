import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  Chip,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Alert,
  Tooltip,
  Stack,
  Card,
  CardContent,
  Divider
} from '@mui/material';
import CampaignIcon from '@mui/icons-material/Campaign';
import AddIcon from '@mui/icons-material/Add';
import PublishIcon from '@mui/icons-material/Publish';
import BlockIcon from '@mui/icons-material/Block';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import RefreshIcon from '@mui/icons-material/Refresh';
import { announcementApi } from '../../api/announcementApi';
import { Announcement, AnnouncementTarget, NotificationPriority, CreateAnnouncementRequest } from '../../types/notification';
import { useAuth } from '../../context/AuthContext';

export const AnnouncementsPage: React.FC = () => {
  const { hasPermission, hasRole } = useAuth();
  const canManageAnnouncements = hasRole('SUPER_ADMIN') || hasPermission('ANNOUNCEMENT_CREATE');
  const isSuperAdmin = hasRole('SUPER_ADMIN');

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Modal State
  const [openCreate, setOpenCreate] = useState<boolean>(false);
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [formData, setFormData] = useState<CreateAnnouncementRequest>({
    title: '',
    message: '',
    priority: 'NORMAL',
    target: 'ALL',
    targetAudience: 'ALL',
    publishImmediately: true
  });

  const loadAnnouncements = async () => {
    setLoading(true);
    setError(null);
    try {
      if (canManageAnnouncements) {
        const res = await announcementApi.getAnnouncements(0, 50);
        setAnnouncements(res.content || []);
      } else {
        const activeList = await announcementApi.getActiveAnnouncements();
        setAnnouncements(Array.isArray(activeList) ? activeList : []);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load announcements.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnnouncements();
  }, [canManageAnnouncements]);

  const handleCreateSubmit = async () => {
    if (!formData.title.trim() || !formData.message.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await announcementApi.createAnnouncement(formData);
      setSuccessMsg('Announcement created successfully.');
      setOpenCreate(false);
      setFormData({
        title: '',
        message: '',
        priority: 'NORMAL',
        target: 'ALL',
        publishImmediately: true
      });
      loadAnnouncements();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create announcement.');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async (id: number) => {
    try {
      await announcementApi.publishAnnouncement(id);
      setSuccessMsg('Announcement published and delivered to target recipients.');
      loadAnnouncements();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to publish announcement.');
    }
  };

  const handleDeactivate = async (id: number) => {
    try {
      await announcementApi.deactivateAnnouncement(id);
      setSuccessMsg('Announcement deactivated successfully.');
      loadAnnouncements();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to deactivate announcement.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await announcementApi.deleteAnnouncement(deleteTarget.id);
      setSuccessMsg(`Announcement "${deleteTarget.title}" deleted successfully.`);
      setDeleteTarget(null);
      loadAnnouncements();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete announcement.');
    } finally {
      setDeleting(false);
    }
  };

  const getStatusChip = (status: string) => {
    switch (status) {
      case 'PUBLISHED':
        return <Chip size="small" label="PUBLISHED" color="success" sx={{ fontWeight: 600 }} />;
      case 'DRAFT':
        return <Chip size="small" label="DRAFT" color="warning" sx={{ fontWeight: 600 }} />;
      case 'CANCELLED':
        return <Chip size="small" label="CANCELLED" color="error" sx={{ fontWeight: 600 }} />;
      case 'EXPIRED':
      default:
        return <Chip size="small" label="EXPIRED" color="default" sx={{ fontWeight: 600 }} />;
    }
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1200, mx: 'auto' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" fontWeight={700} gutterBottom>
            Institute Announcements
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {canManageAnnouncements
              ? 'Broadcast official notices, schedule changes, holiday updates, and events to students and staff.'
              : 'Official notices, schedule updates, holidays, and important announcements.'}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            startIcon={<RefreshIcon />}
            variant="outlined"
            onClick={loadAnnouncements}
            disabled={loading}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Refresh
          </Button>
          {canManageAnnouncements && (
            <Button
              id="create-announcement-btn"
              startIcon={<AddIcon />}
              variant="contained"
              onClick={() => setOpenCreate(true)}
              sx={{ textTransform: 'none', fontWeight: 600 }}
            >
              Create Announcement
            </Button>
          )}
        </Box>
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
              Loading announcements...
            </Typography>
          </Box>
        ) : announcements.length === 0 ? (
          <Box sx={{ p: 6, textAlign: 'center' }}>
            <CampaignIcon sx={{ fontSize: 48, color: 'text.secondary', opacity: 0.5, mb: 1.5 }} />
            <Typography variant="h6" fontWeight={600}>
              No Announcements Yet
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {canManageAnnouncements
                ? 'Create and publish your first announcement to notify students or staff.'
                : 'No active institute announcements at this time.'}
            </Typography>
          </Box>
        ) : !canManageAnnouncements ? (
          <Box sx={{ p: { xs: 2, sm: 3 } }}>
            <Stack spacing={2}>
              {announcements.map((item) => (
                <Card
                  key={item.id}
                  elevation={0}
                  sx={{
                    borderRadius: 2.5,
                    border: '1px solid var(--rbg-border)',
                    borderLeft: `4px solid ${
                      item.priority === 'URGENT' || item.priority === 'HIGH' ? '#dc2626' : '#1e40af'
                    }`,
                  }}
                >
                  <CardContent sx={{ p: 2.5 }}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={1} mb={1}>
                      <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)">
                        {item.title}
                      </Typography>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Chip
                          size="small"
                          label={item.priority}
                          color={item.priority === 'HIGH' || item.priority === 'URGENT' ? 'error' : 'default'}
                          sx={{ fontWeight: 600, fontSize: '0.72rem' }}
                        />
                        {item.createdAt && (
                          <Typography variant="caption" color="text.secondary">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </Typography>
                        )}
                      </Stack>
                    </Stack>
                    <Divider sx={{ my: 1 }} />
                    <Typography variant="body1" color="var(--rbg-text-secondary)" sx={{ whiteSpace: 'pre-line', lineHeight: 1.65 }}>
                      {item.message}
                    </Typography>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead sx={{ bgcolor: 'background.default' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Title & Content</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="center">Target Audience</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="center">Priority</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="center">Status</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Created By</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} align="center">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {announcements.map((item) => (
                  <TableRow key={item.id} hover>
                    <TableCell sx={{ maxWidth: 350 }}>
                      <Typography variant="subtitle2" fontWeight={700}>
                        {item.title}
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          lineHeight: 1.4
                        }}
                      >
                        {item.message}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        size="small"
                        label={item.targetAudience || item.target || 'ALL'}
                        variant="outlined"
                        color="primary"
                        sx={{ fontWeight: 600, fontSize: '0.7rem' }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        size="small"
                        label={item.priority}
                        color={item.priority === 'HIGH' || item.priority === 'URGENT' ? 'error' : 'default'}
                        sx={{ fontWeight: 600, fontSize: '0.7rem' }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      {getStatusChip(item.status)}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={500}>
                        {item.createdByUsername || item.createdByName || 'Staff'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ''}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1, flexWrap: 'wrap' }}>
                        {item.status === 'DRAFT' && (
                          <Tooltip title="Publish announcement">
                            <Button
                              size="small"
                              variant="outlined"
                              color="success"
                              startIcon={<PublishIcon />}
                              onClick={() => handlePublish(item.id)}
                              sx={{ textTransform: 'none', fontSize: '0.75rem' }}
                            >
                              Publish
                            </Button>
                          </Tooltip>
                        )}
                        {item.status === 'PUBLISHED' && (
                          <Tooltip title="Deactivate announcement">
                            <Button
                              size="small"
                              variant="outlined"
                              color="warning"
                              startIcon={<BlockIcon />}
                              onClick={() => handleDeactivate(item.id)}
                              sx={{ textTransform: 'none', fontSize: '0.75rem' }}
                            >
                              Deactivate
                            </Button>
                          </Tooltip>
                        )}
                        {isSuperAdmin && (
                          <Tooltip title="Delete announcement permanently">
                            <Button
                              size="small"
                              variant="outlined"
                              color="error"
                              startIcon={<DeleteOutlineIcon />}
                              onClick={() => setDeleteTarget(item)}
                              sx={{ textTransform: 'none', fontSize: '0.75rem' }}
                            >
                              Delete
                            </Button>
                          </Tooltip>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Create Announcement Dialog */}
      <Dialog open={openCreate} onClose={() => setOpenCreate(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
          <CampaignIcon color="primary" />
          Create New Announcement
        </DialogTitle>
        <DialogContent dividers>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}>
            <TextField
              id="announcement-title-input"
              label="Announcement Title"
              fullWidth
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g. Holiday Notice / Technical Workshop"
            />

            <TextField
              id="announcement-message-input"
              label="Announcement Message"
              fullWidth
              required
              multiline
              rows={4}
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              placeholder="Provide clear, detailed information for students or staff..."
            />

            <Box sx={{ display: 'flex', gap: 2 }}>
              <FormControl fullWidth>
                <InputLabel>Priority</InputLabel>
                <Select
                  value={formData.priority}
                  label="Priority"
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value as NotificationPriority })}
                >
                  <MenuItem value="LOW">Low</MenuItem>
                  <MenuItem value="NORMAL">Normal</MenuItem>
                  <MenuItem value="HIGH">High</MenuItem>
                  <MenuItem value="URGENT">Urgent</MenuItem>
                </Select>
              </FormControl>

              <FormControl fullWidth>
                <InputLabel>Target Audience</InputLabel>
                <Select
                  value={formData.targetAudience || formData.target || 'ALL'}
                  label="Target Audience"
                  onChange={(e) => {
                    const v = e.target.value as AnnouncementTarget;
                    setFormData({ ...formData, target: v, targetAudience: v });
                  }}
                >
                  <MenuItem value="ALL">All Institute</MenuItem>
                  <MenuItem value="COURSE">Specific Course</MenuItem>
                  <MenuItem value="BATCH">Specific Batch</MenuItem>
                  <MenuItem value="ROLE">Specific Role</MenuItem>
                </Select>
              </FormControl>
            </Box>

            <FormControl fullWidth>
              <InputLabel>Publish Action</InputLabel>
              <Select
                value={formData.publishImmediately ? 'YES' : 'NO'}
                label="Publish Action"
                onChange={(e) => setFormData({ ...formData, publishImmediately: e.target.value === 'YES' })}
              >
                <MenuItem value="YES">Publish and notify recipients immediately</MenuItem>
                <MenuItem value="NO">Save as Draft (publish manually later)</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setOpenCreate(false)} disabled={saving}>
            Cancel
          </Button>
          <Button
            id="submit-announcement-btn"
            variant="contained"
            onClick={handleCreateSubmit}
            disabled={saving || !formData.title.trim() || !formData.message.trim()}
            startIcon={saving ? <CircularProgress size={16} /> : <CampaignIcon />}
          >
            Create Announcement
          </Button>
        </DialogActions>
      </Dialog>

      {/* Super Admin Delete Announcement Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onClose={() => !deleting && setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Delete Announcement?</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="text.secondary">
            Are you sure you want to permanently delete <strong>{deleteTarget?.title}</strong>? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setDeleteTarget(null)} disabled={deleting}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleConfirmDelete}
            disabled={deleting}
          >
            {deleting ? 'Deleting...' : 'Delete Permanently'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
