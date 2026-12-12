import React, { useEffect, useState, useCallback } from 'react';
import {
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Typography,
  Alert,
} from '@mui/material';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import PaymentsIcon from '@mui/icons-material/Payments';
import QuizIcon from '@mui/icons-material/Quiz';
import DescriptionIcon from '@mui/icons-material/Description';
import PhoneCallbackIcon from '@mui/icons-material/PhoneCallback';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import TimelineIcon from '@mui/icons-material/Timeline';
import { studentApi } from '../../api/studentApi';
import { StudentTimelineEvent } from '../../types/student';

interface Props {
  studentId: number;
}

export const StudentTimelineTab: React.FC<Props> = ({ studentId }) => {
  const [events, setEvents] = useState<StudentTimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTimeline = useCallback(async () => {
    try {
      setLoading(true);
      const data = await studentApi.getStudentTimeline(studentId);
      setEvents(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load student activity timeline.');
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    loadTimeline();
  }, [loadTimeline]);

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'ENROLLMENT':
        return <PersonAddIcon sx={{ color: 'var(--rbg-text-accent)' }} />;
      case 'FEE_PAYMENT':
        return <PaymentsIcon sx={{ color: '#16a34a' }} />;
      case 'EXAM':
        return <QuizIcon sx={{ color: 'var(--rbg-text-accent)' }} />;
      case 'DOCUMENT_UPLOAD':
        return <DescriptionIcon sx={{ color: '#8b5cf6' }} />;
      case 'FOLLOW_UP':
        return <PhoneCallbackIcon sx={{ color: '#d97706' }} />;
      case 'CERTIFICATE':
        return <WorkspacePremiumIcon sx={{ color: '#eab308' }} />;
      default:
        return <TimelineIcon sx={{ color: '#64748b' }} />;
    }
  };

  return (
    <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
      <CardContent sx={{ p: 3 }}>
        <Box mb={3}>
          <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)">
            Chronological Activity Timeline
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Full audit history of admissions, exam milestones, fee receipts, verified documents, and counselling events.
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
            {error}
          </Alert>
        )}

        {loading ? (
          <Box display="flex" justifyContent="center" py={6}>
            <CircularProgress />
          </Box>
        ) : events.length === 0 ? (
          <Paper variant="outlined" sx={{ p: 5, textAlign: 'center', borderRadius: 2, bgcolor: 'var(--rbg-bg-subtle)' }}>
            <Typography variant="body2" color="text.secondary">
              No recorded activities found for this student.
            </Typography>
          </Paper>
        ) : (
          <Box sx={{ position: 'relative', pl: { xs: 2, sm: 4 }, '&::before': {
            content: '""',
            position: 'absolute',
            top: 16,
            bottom: 16,
            left: { xs: 15, sm: 31 },
            width: 2,
            bgcolor: '#e2e8f0',
          } }}>
            <Stack spacing={3}>
              {events.map((event) => (
                <Stack key={event.id} direction="row" spacing={2.5} alignItems="flex-start" sx={{ position: 'relative' }}>
                  {/* Icon Circle */}
                  <Box
                    sx={{
                      width: 36,
                      height: 36,
                      borderRadius: '50%',
                      bgcolor: 'var(--rbg-bg-surface)',
                      border: '2px solid var(--rbg-border-strong)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 1,
                      boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
                      flexShrink: 0,
                    }}
                  >
                    {getEventIcon(event.eventType)}
                  </Box>

                  {/* Content Card */}
                  <Paper
                    variant="outlined"
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      bgcolor: 'var(--rbg-bg-surface)',
                      flexGrow: 1,
                      borderColor: 'var(--rbg-border)',
                      '&:hover': { borderColor: 'primary.light', boxShadow: '0 4px 12px rgba(0,0,0,0.04)' },
                    }}
                  >
                    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} mb={0.5}>
                      <Typography variant="subtitle2" fontWeight={700} color="var(--rbg-text-primary)">
                        {event.title}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" fontWeight={500}>
                        {new Date(event.timestamp).toLocaleString()}
                      </Typography>
                    </Stack>

                    <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-wrap' }}>
                      {event.description}
                    </Typography>

                    <Box mt={1}>
                      <Chip
                        label={event.status}
                        size="small"
                        color={
                          event.status === 'COMPLETED' || event.status === 'PASS' || event.status === 'SUCCESS' || event.status === 'ISSUED'
                            ? 'success'
                            : event.status === 'FAIL'
                            ? 'error'
                            : 'default'
                        }
                        sx={{ fontWeight: 700, fontSize: '0.65rem', height: 20 }}
                      />
                    </Box>
                  </Paper>
                </Stack>
              ))}
            </Stack>
          </Box>
        )}
      </CardContent>
    </Card>
  );
};
