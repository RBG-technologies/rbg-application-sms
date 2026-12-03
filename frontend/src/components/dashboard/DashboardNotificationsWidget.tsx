import React, { useState, useEffect } from 'react';
import {
  Card,
  CardHeader,
  CardContent,
  Typography,
  Box,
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
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { useNavigate } from 'react-router-dom';
import { notificationApi } from '../../api/notificationApi';
import { Notification, NotificationType } from '../../types/notification';

export const DashboardNotificationsWidget: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const navigate = useNavigate();

  useEffect(() => {
    const loadData = async () => {
      try {
        const [unreadRes, recentRes] = await Promise.all([
          notificationApi.getUnreadCount(),
          notificationApi.getRecentNotifications()
        ]);
        setUnreadCount(unreadRes.unreadCount || 0);
        setNotifications((recentRes || []).slice(0, 4));
      } catch (err) {
        console.error('Failed to load dashboard notifications', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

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

  return (
    <Card sx={{ height: '100%', borderRadius: 2, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
      <CardHeader
        title={
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <NotificationsIcon color="primary" />
              <Typography variant="h6" fontWeight={700}>
                Notifications & Communication
              </Typography>
            </Box>
            {unreadCount > 0 ? (
              <Chip
                label={`${unreadCount} unread`}
                color="error"
                size="small"
                sx={{ fontWeight: 600 }}
              />
            ) : (
              <Chip
                label="All caught up"
                color="success"
                size="small"
                variant="outlined"
                sx={{ fontWeight: 600 }}
              />
            )}
          </Box>
        }
        sx={{ pb: 1 }}
      />
      <CardContent sx={{ pt: 1 }}>
        {loading ? (
          <Box sx={{ py: 3, textAlign: 'center' }}>
            <CircularProgress size={24} />
          </Box>
        ) : notifications.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
            No recent notifications or announcements.
          </Typography>
        ) : (
          <List sx={{ p: 0 }}>
            {notifications.map((notif) => (
              <ListItem
                key={notif.id}
                onClick={() => {
                  if (notif.actionUrl) navigate(notif.actionUrl);
                  else navigate('/notifications');
                }}
                sx={{
                  px: 1.5,
                  py: 1,
                  mb: 0.5,
                  borderRadius: 1.5,
                  cursor: 'pointer',
                  bgcolor: notif.isRead ? 'transparent' : 'action.hover',
                  '&:hover': { bgcolor: 'action.selected' }
                }}
              >
                <ListItemIcon sx={{ minWidth: 32 }}>
                  {getTypeIcon(notif.type)}
                </ListItemIcon>
                <ListItemText
                  primary={
                    <Typography variant="body2" fontWeight={notif.isRead ? 500 : 700} noWrap>
                      {notif.title}
                    </Typography>
                  }
                  secondary={
                    <Typography variant="caption" color="text.secondary" noWrap display="block">
                      {notif.message}
                    </Typography>
                  }
                />
              </ListItem>
            ))}
          </List>
        )}

        <Box sx={{ mt: 2, textAlign: 'center' }}>
          <Button
            size="small"
            endIcon={<ArrowForwardIcon />}
            onClick={() => navigate('/notifications')}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Open Notification Center
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
};
