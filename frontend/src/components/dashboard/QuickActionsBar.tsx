import React from 'react';
import { Stack, Button, Typography, Paper } from '@mui/material';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import PostAddIcon from '@mui/icons-material/PostAdd';
import PaymentIcon from '@mui/icons-material/Payment';
import SchoolIcon from '@mui/icons-material/School';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export const QuickActionsBar: React.FC = () => {
  const navigate = useNavigate();
  const { hasPermission } = useAuth();

  const actions = [
    {
      label: '+ Add Student',
      path: '/students/new',
      permission: 'STUDENT_CREATE',
      icon: <PersonAddIcon fontSize="small" />,
    },
    {
      label: '+ Add Course',
      path: '/courses',
      permission: 'COURSE_CREATE',
      icon: <SchoolIcon fontSize="small" />,
    },
    {
      label: '+ Add Batch',
      path: '/batches',
      permission: 'BATCH_CREATE',
      icon: <AddCircleOutlineIcon fontSize="small" />,
    },
    {
      label: '+ Mark Attendance',
      path: '/attendance',
      permission: 'ATTENDANCE_CREATE',
      icon: <EventAvailableIcon fontSize="small" />,
    },
    {
      label: '+ Create Exam',
      path: '/exams/create',
      permission: 'EXAM_CREATE',
      icon: <PostAddIcon fontSize="small" />,
    },
    {
      label: '+ Record Payment',
      path: '/fees',
      permission: 'PAYMENT_CREATE',
      icon: <PaymentIcon fontSize="small" />,
    },
    {
      label: 'Search Student',
      path: '/students',
      permission: 'STUDENT_VIEW',
      icon: <PersonAddIcon fontSize="small" />,
    },
    {
      label: 'View Reports',
      path: '/reports',
      permission: 'REPORT_VIEW',
      icon: <SchoolIcon fontSize="small" />,
    },
  ];

  const visibleActions = actions.filter((a) => hasPermission(a.permission));

  if (visibleActions.length === 0) return null;

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2,
        mb: 3,
        borderRadius: 3,
        bgcolor: 'var(--rbg-bg-surface)',
        border: '1px solid var(--rbg-border)',
      }}
    >
      <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ md: 'center' }} spacing={1.5} flexWrap="wrap">
        <Typography variant="body2" fontWeight={700} color="text.secondary" sx={{ minWidth: 100 }}>
          Quick Actions:
        </Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ gap: 1 }}>
          {visibleActions.map((act) => (
            <Button
              key={act.label}
              size="small"
              variant="outlined"
              startIcon={act.icon}
              onClick={() => navigate(act.path)}
              sx={{
                borderRadius: 2,
                textTransform: 'none',
                fontWeight: 600,
                fontSize: '0.8125rem',
                borderColor: 'var(--rbg-border-strong)',
                color: 'var(--rbg-text-heading)',
                '&:hover': {
                  borderColor: 'var(--rbg-text-accent)',
                  bgcolor: 'var(--rbg-bg-soft-blue)',
                  color: 'var(--rbg-text-accent)',
                },
              }}
            >
              {act.label}
            </Button>
          ))}
        </Stack>
      </Stack>
    </Paper>
  );
};
