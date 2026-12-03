import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Paper,
  Tabs,
  Tab,
  Button,
  Chip,
  IconButton,
  Card,
  CardContent,
  Grid,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  CircularProgress,
  Pagination,
  Tooltip
} from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import PaymentIcon from '@mui/icons-material/Payment';
import CampaignIcon from '@mui/icons-material/Campaign';
import QuizIcon from '@mui/icons-material/Quiz';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import RefreshIcon from '@mui/icons-material/Refresh';
import MarkEmailReadIcon from '@mui/icons-material/MarkEmailRead';
import { useNavigate } from 'react-router-dom';
import { notificationApi } from '../../api/notificationApi';
import { Notification, NotificationType, NotificationPriority } from '../../types/notification';

export const NotificationsPage: React.FC = () => {
  const [tabIndex, setTabIndex] = useState<number>(0); // 0 = All, 1 = Unread
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalElements, setTotalElements] = useState<number>(0);
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');

  const navigate = useNavigate();

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const unreadOnly = tabIndex === 1 ? true : undefined;
      const res = await notificationApi.getUserNotifications(unreadOnly, page - 1, 15);
      setNotifications(res.content || []);
      setTotalPages(res.totalPages || 1);
      setTotalElements(res.totalElements || 0);
    } catch (err) {
      console.error('Failed to load notifications', err);
    } finally {
      setLoading(false);
    }
  }, [tabIndex, page]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkAsRead = async (id: number) => {
    try {
      await notificationApi.markAsRead(id);
      setNotifications(prev =>
        prev.map(item => (item.id === id ? { ...item, isRead: true } : item))
      );
    } catch (err) {
      console.error('Failed to mark read', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      setNotifications(prev => prev.map(item => ({ ...item, isRead: true })));
      if (tabIndex === 1) {
        loadNotifications();
      }
    } catch (err) {
      console.error('Failed to mark all as read', err);
    }
  };

  const handleActionClick = (notif: Notification) => {
    if (!notif.isRead) {
      handleMarkAsRead(notif.id);
    }
    if (notif.actionUrl) {
      navigate(notif.actionUrl);
    }
  };

  const filteredNotifications = notifications.filter(notif => {
    if (typeFilter !== 'ALL' && notif.type !== typeFilter) return false;
    if (priorityFilter !== 'ALL' && notif.priority !== priorityFilter) return false;
    return true;
  });

  const getTypeIcon = (type: NotificationType) => {
    switch (type) {
      case 'FEE_REMINDER':
      case 'PAYMENT_RECEIVED':
        return <PaymentIcon color="primary" />;
      case 'LOW_ATTENDANCE':
        return <WarningAmberIcon color="warning" />;
      case 'EXAM_PUBLISHED':
      case 'EXAM_REMINDER':
        return <QuizIcon color="info" />;
      case 'RESULT_PUBLISHED':
        return <EmojiEventsIcon color="success" />;
      case 'GENERAL_ANNOUNCEMENT':
      default:
        return <CampaignIcon color="secondary" />;
    }
  };

  const getPriorityColor = (priority: NotificationPriority): 'default' | 'primary' | 'warning' | 'error' => {
    switch (priority) {
      case 'URGENT':
        return 'error';
      case 'HIGH':
        return 'warning';
      case 'NORMAL':
        return 'primary';
      case 'LOW':
      default:
        return 'default';
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1100, mx: 'auto' }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" fontWeight={700} gutterBottom>
            Notification Center
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Stay informed with academic alerts, exam updates, fee notices, and announcements ({totalElements} total).
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Refresh notifications">
            <IconButton onClick={loadNotifications} sx={{ border: '1px solid', borderColor: 'divider' }}>
              <RefreshIcon />
            </IconButton>
          </Tooltip>
          <Button
            id="mark-all-read-page-btn"
            variant="outlined"
            startIcon={<DoneAllIcon />}
            onClick={handleMarkAllAsRead}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Mark All as Read
          </Button>
        </Box>
      </Box>

      {/* Tabs and Filters Bar */}
      <Paper sx={{ mb: 3, borderRadius: 2, overflow: 'hidden' }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 2, pt: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
          <Tabs
            value={tabIndex}
            onChange={(_, val) => {
              setTabIndex(val);
              setPage(1);
            }}
          >
            <Tab label="All Notifications" id="tab-all-notifications" sx={{ fontWeight: 600, textTransform: 'none' }} />
            <Tab label="Unread Only" id="tab-unread-notifications" sx={{ fontWeight: 600, textTransform: 'none' }} />
          </Tabs>

          <Box sx={{ display: 'flex', gap: 1.5, py: 1 }}>
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel>Type</InputLabel>
              <Select
                value={typeFilter}
                label="Type"
                onChange={e => setTypeFilter(e.target.value)}
              >
                <MenuItem value="ALL">All Types</MenuItem>
                <MenuItem value="FEE_REMINDER">Fee Reminder</MenuItem>
                <MenuItem value="LOW_ATTENDANCE">Low Attendance</MenuItem>
                <MenuItem value="EXAM_PUBLISHED">Exam Published</MenuItem>
                <MenuItem value="RESULT_PUBLISHED">Result Published</MenuItem>
                <MenuItem value="GENERAL_ANNOUNCEMENT">Announcement</MenuItem>
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 130 }}>
              <InputLabel>Priority</InputLabel>
              <Select
                value={priorityFilter}
                label="Priority"
                onChange={e => setPriorityFilter(e.target.value)}
              >
                <MenuItem value="ALL">All Priorities</MenuItem>
                <MenuItem value="URGENT">Urgent</MenuItem>
                <MenuItem value="HIGH">High</MenuItem>
                <MenuItem value="NORMAL">Normal</MenuItem>
                <MenuItem value="LOW">Low</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </Box>
      </Paper>

      {/* Notifications List */}
      {loading ? (
        <Box sx={{ p: 6, textAlign: 'center' }}>
          <CircularProgress />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            Loading notifications...
          </Typography>
        </Box>
      ) : filteredNotifications.length === 0 ? (
        <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 2 }}>
          <CheckCircleOutlineIcon sx={{ fontSize: 56, color: 'text.secondary', opacity: 0.5, mb: 2 }} />
          <Typography variant="h6" fontWeight={600} gutterBottom>
            You're all caught up!
          </Typography>
          <Typography variant="body2" color="text.secondary">
            No {tabIndex === 1 ? 'unread ' : ''}notifications matching your filter criteria.
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={2}>
          {filteredNotifications.map(notif => (
            <Grid item xs={12} key={notif.id}>
              <Card
                sx={{
                  borderRadius: 2,
                  boxShadow: notif.isRead ? 'none' : '0 2px 10px rgba(0,0,0,0.06)',
                  bgcolor: notif.isRead ? 'background.paper' : 'action.hover',
                  border: '1px solid',
                  borderColor: notif.isRead ? 'divider' : 'primary.light',
                  borderLeft: notif.isRead ? '1px solid' : '5px solid',
                  borderLeftColor: notif.isRead ? 'divider' : 'primary.main',
                  transition: 'all 0.2s',
                  '&:hover': {
                    boxShadow: '0 4px 14px rgba(0,0,0,0.1)'
                  }
                }}
              >
                <CardContent sx={{ p: { xs: 2, sm: 2.5 }, '&:last-child': { pb: { xs: 2, sm: 2.5 } } }}>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                      <Box sx={{ p: 1, borderRadius: 2, bgcolor: 'background.paper', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {getTypeIcon(notif.type)}
                      </Box>
                      <Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5, flexWrap: 'wrap' }}>
                          <Typography variant="subtitle1" fontWeight={notif.isRead ? 600 : 700}>
                            {notif.title}
                          </Typography>
                          <Chip
                            size="small"
                            label={notif.priority}
                            color={getPriorityColor(notif.priority)}
                            sx={{ height: 20, fontSize: '0.65rem', fontWeight: 600 }}
                          />
                          {!notif.isRead && (
                            <Chip
                              size="small"
                              label="UNREAD"
                              color="error"
                              variant="outlined"
                              sx={{ height: 20, fontSize: '0.65rem', fontWeight: 700 }}
                            />
                          )}
                        </Box>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5, lineHeight: 1.5 }}>
                          {notif.message}
                        </Typography>
                        <Typography variant="caption" color="text.disabled">
                          {formatDate(notif.createdAt)}
                          {notif.readAt && ` • Read ${formatDate(notif.readAt)}`}
                        </Typography>
                      </Box>
                    </Box>

                    {/* Action buttons */}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                      {!notif.isRead && (
                        <Tooltip title="Mark as read">
                          <IconButton
                            size="small"
                            onClick={() => handleMarkAsRead(notif.id)}
                            sx={{ border: '1px solid', borderColor: 'divider' }}
                          >
                            <MarkEmailReadIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      {notif.actionUrl && (
                        <Button
                          size="small"
                          variant="contained"
                          endIcon={<ArrowForwardIcon />}
                          onClick={() => handleActionClick(notif)}
                          sx={{ textTransform: 'none', fontWeight: 600 }}
                        >
                          View Details
                        </Button>
                      )}
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
          <Pagination
            count={totalPages}
            page={page}
            onChange={(_, val) => setPage(val)}
            color="primary"
          />
        </Box>
      )}
    </Box>
  );
};
