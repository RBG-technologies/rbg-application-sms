import React, { useState, useEffect, useRef } from 'react';
import {
  IconButton,
  Badge,
  Menu,
  Typography,
  Box,
  Divider,
  Button,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  CircularProgress
} from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import PaymentIcon from '@mui/icons-material/Payment';
import CampaignIcon from '@mui/icons-material/Campaign';
import QuizIcon from '@mui/icons-material/Quiz';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import { useNavigate } from 'react-router-dom';
import { notificationApi } from '../../api/notificationApi';
import { Notification, NotificationType, NotificationPriority } from '../../types/notification';

export const NotificationBell: React.FC = () => {
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [recentNotifications, setRecentNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const bellBtnRef = useRef<HTMLButtonElement | null>(null);
  const navigate = useNavigate();

  const fetchUnreadCount = async () => {
    try {
      const res = await notificationApi.getUnreadCount();
      setUnreadCount(res.unreadCount || 0);
    } catch {
      // fail-safe
    }
  };

  const fetchRecent = async () => {
    setLoading(true);
    try {
      const list = await notificationApi.getRecentNotifications();
      setRecentNotifications(list || []);
    } catch {
      // fail-safe
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const handleClick = () => {
    setMenuOpen(true);
    fetchRecent();
  };

  const handleClose = () => {
    setMenuOpen(false);
  };

  const handleMarkAsRead = async (e: React.MouseEvent, notif: Notification) => {
    e.stopPropagation();
    try {
      await notificationApi.markAsRead(notif.id);
      setRecentNotifications(prev =>
        prev.map(item => (item.id === notif.id ? { ...item, isRead: true } : item))
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark read', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      setRecentNotifications(prev => prev.map(item => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all as read', err);
    }
  };

  const handleItemClick = (notif: Notification) => {
    handleClose();
    if (!notif.isRead) {
      notificationApi.markAsRead(notif.id).catch(() => {});
      setUnreadCount(prev => Math.max(0, prev - 1));
    }

    if (notif.actionUrl) {
      navigate(notif.actionUrl);
    } else {
      navigate('/notifications');
    }
  };

  const getTypeIcon = (type: NotificationType) => {
    switch (type) {
      case 'FEE_REMINDER':
      case 'PAYMENT_RECEIVED':
        return <PaymentIcon fontSize="small" color="primary" />;
      case 'LOW_ATTENDANCE':
        return <WarningAmberIcon fontSize="small" color="warning" />;
      case 'EXAM_PUBLISHED':
      case 'EXAM_REMINDER':
        return <QuizIcon fontSize="small" color="info" />;
      case 'RESULT_PUBLISHED':
        return <EmojiEventsIcon fontSize="small" color="success" />;
      case 'GENERAL_ANNOUNCEMENT':
      default:
        return <CampaignIcon fontSize="small" color="secondary" />;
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

  const formatTimeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / (1000 * 60));
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  return (
    <>
      <IconButton
        ref={bellBtnRef}
        id="notification-bell-btn"
        color="inherit"
        onClick={handleClick}
        aria-label={`Notifications (${unreadCount} unread)`}
        sx={{
          mr: 1,
          transition: 'transform 0.2s ease-in-out',
          '&:hover': { transform: 'scale(1.08)' }
        }}
      >
        <Badge
          badgeContent={unreadCount}
          color="error"
          max={99}
          id="notification-badge"
          sx={{
            '& .MuiBadge-badge': {
              fontWeight: 700,
              fontSize: '0.75rem',
              animation: unreadCount > 0 ? 'pulse 2s infinite' : 'none',
              '@keyframes pulse': {
                '0%': { transform: 'scale(1)' },
                '50%': { transform: 'scale(1.15)' },
                '100%': { transform: 'scale(1)' }
              }
            }
          }}
        >
          <NotificationsIcon />
        </Badge>
      </IconButton>

      <Menu
        anchorEl={bellBtnRef.current}
        open={menuOpen}
        onClose={handleClose}
        disableScrollLock
        PaperProps={{
          sx: {
            width: 380,
            maxWidth: 'calc(100vw - 24px)',
            maxHeight: 520,
            borderRadius: 2,
            boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
            overflow: 'hidden',
            mt: 1,
          }
        }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        {/* Header */}
        <Box sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: 'background.paper' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="subtitle1" fontWeight={700}>
              Notifications
            </Typography>
            {unreadCount > 0 && (
              <Chip
                size="small"
                label={`${unreadCount} new`}
                color="error"
                sx={{ height: 20, fontSize: '0.7rem', fontWeight: 600 }}
              />
            )}
          </Box>
          {unreadCount > 0 && (
            <Button
              id="mark-all-read-menu-btn"
              size="small"
              startIcon={<DoneAllIcon fontSize="small" />}
              onClick={handleMarkAllAsRead}
              sx={{ fontSize: '0.75rem', textTransform: 'none' }}
            >
              Mark all read
            </Button>
          )}
        </Box>
        <Divider />

        {/* Content list */}
        {loading ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <CircularProgress size={28} />
          </Box>
        ) : recentNotifications.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <CheckCircleOutlineIcon sx={{ fontSize: 40, color: 'text.secondary', mb: 1, opacity: 0.6 }} />
            <Typography variant="body2" color="text.secondary" fontWeight={500}>
              You're all caught up!
            </Typography>
            <Typography variant="caption" color="text.disabled">
              No recent notifications to show.
            </Typography>
          </Box>
        ) : (
          <List sx={{ p: 0, maxHeight: 360, overflowY: 'auto' }}>
            {recentNotifications.map(notif => (
              <ListItem
                key={notif.id}
                alignItems="flex-start"
                onClick={() => handleItemClick(notif)}
                sx={{
                  px: 2,
                  py: 1.5,
                  cursor: 'pointer',
                  bgcolor: notif.isRead ? 'transparent' : 'action.hover',
                  transition: 'background-color 0.2s',
                  '&:hover': { bgcolor: 'action.selected' },
                  borderLeft: notif.isRead ? 'none' : '3px solid',
                  borderColor: 'primary.main'
                }}
              >
                <ListItemIcon sx={{ minWidth: 36, mt: 0.5 }}>
                  {getTypeIcon(notif.type)}
                </ListItemIcon>
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                      <Typography
                        variant="body2"
                        fontWeight={notif.isRead ? 500 : 700}
                        noWrap
                        sx={{ maxWidth: 200 }}
                      >
                        {notif.title}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <Chip
                          size="small"
                          label={notif.priority}
                          color={getPriorityColor(notif.priority)}
                          sx={{ height: 18, fontSize: '0.65rem' }}
                        />
                        {!notif.isRead && (
                          <IconButton
                            size="small"
                            title="Mark as read"
                            onClick={(e) => handleMarkAsRead(e, notif)}
                            sx={{ p: 0.25 }}
                          >
                            <CheckCircleOutlineIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        )}
                      </Box>
                    </Box>
                  }
                  secondary={
                    <>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          mt: 0.5,
                          lineHeight: 1.3
                        }}
                      >
                        {notif.message}
                      </Typography>
                      <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mt: 0.5 }}>
                        {formatTimeAgo(notif.createdAt)}
                      </Typography>
                    </>
                  }
                />
              </ListItem>
            ))}
          </List>
        )}

        <Divider />
        {/* Footer */}
        <Box sx={{ p: 1, textAlign: 'center', bgcolor: 'background.default' }}>
          <Button
            id="view-all-notifications-btn"
            fullWidth
            size="small"
            onClick={() => {
              handleClose();
              navigate('/notifications');
            }}
            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.8rem' }}
          >
            View All Notifications
          </Button>
        </Box>
      </Menu>
    </>
  );
};
