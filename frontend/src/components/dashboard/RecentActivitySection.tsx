import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Stack,
  Box,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  CircularProgress,
  Alert,
} from '@mui/material';
import HistoryIcon from '@mui/icons-material/History';
import CircleIcon from '@mui/icons-material/Circle';
import { RecentActivity } from '../../types/dashboard';

interface RecentActivitySectionProps {
  activities: RecentActivity[];
  loading: boolean;
  error?: string | null;
}

export const RecentActivitySection: React.FC<RecentActivitySectionProps> = ({
  activities,
  loading,
  error,
}) => {
  if (loading) {
    return (
      <Card sx={{ p: 4, textAlign: 'center', borderRadius: 3, mb: 3 }}>
        <CircularProgress size={36} />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          Loading recent activities...
        </Typography>
      </Card>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
        {error}
      </Alert>
    );
  }

  const formatTime = (timestamp: string) => {
    try {
      const d = new Date(timestamp);
      return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return timestamp;
    }
  };

  return (
    <Card sx={{ borderRadius: 3, border: '1px solid var(--rbg-border)', mb: 4 }}>
      <CardContent sx={{ p: 2.5 }}>
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
          <HistoryIcon color="primary" />
          <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)">
            Recent Institute Activity
          </Typography>
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
          Audited lifecycle transactions and operational updates (latest 15 events)
        </Typography>

        {activities && activities.length > 0 ? (
          <List sx={{ p: 0 }}>
            {activities.map((act, index) => (
              <React.Fragment key={act.id || index}>
                <ListItem alignItems="flex-start" sx={{ px: 0, py: 1.25 }}>
                  <ListItemIcon sx={{ minWidth: 28, mt: 0.8 }}>
                    <CircleIcon sx={{ fontSize: 10, color: '#3b82f6' }} />
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={0.5}>
                        <Typography variant="body2" fontWeight={600} color="var(--rbg-text-heading)">
                          {act.description || act.action}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {formatTime(act.timestamp)}
                        </Typography>
                      </Stack>
                    }
                    secondary={
                      <Typography variant="caption" color="text.secondary" sx={{ mt: 0.25, display: 'block' }}>
                        By: <strong>{act.userFullName || act.username}</strong>
                        {act.entityName && ` | Target: ${act.entityName}`}
                      </Typography>
                    }
                  />
                </ListItem>
                {index < activities.length - 1 && <Divider component="li" />}
              </React.Fragment>
            ))}
          </List>
        ) : (
          <Box sx={{ p: 4, textAlign: 'center', bgcolor: 'var(--rbg-bg-subtle)', borderRadius: 2 }}>
            <Typography variant="body2" color="text.secondary">
              No recent activity recorded yet.
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  );
};
