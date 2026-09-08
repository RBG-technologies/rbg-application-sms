import React from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  CardActionArea,
  Chip,
  Stack,
} from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import ClassIcon from '@mui/icons-material/Class';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import PaymentsIcon from '@mui/icons-material/Payments';
import WorkOutlineIcon from '@mui/icons-material/WorkOutline';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const DashboardPage: React.FC = () => {
  const { user, hasPermission } = useAuth();
  const navigate = useNavigate();

  const quickActions = [
    {
      title: 'Students Management',
      desc: 'Register, lookup 360° profile, generate student code RBG760001',
      icon: <PeopleIcon sx={{ fontSize: 36, color: '#1e40af' }} />,
      path: '/students',
      permission: 'STUDENT_VIEW',
    },
    {
      title: 'Batches & Scheduling',
      desc: 'Manage course batches, class timings, and trainers',
      icon: <ClassIcon sx={{ fontSize: 36, color: '#0284c7' }} />,
      path: '/batches',
      permission: 'BATCH_VIEW',
    },
    {
      title: 'Attendance Marking',
      desc: 'Record daily batch attendance and view risk reports',
      icon: <EventAvailableIcon sx={{ fontSize: 36, color: '#059669' }} />,
      path: '/attendance',
      permission: 'ATTENDANCE_VIEW',
    },
    {
      title: 'Fee Collection',
      desc: 'Track student dues, receipts, and payment transactions',
      icon: <PaymentsIcon sx={{ fontSize: 36, color: '#d97706' }} />,
      path: '/fees',
      permission: 'FEE_VIEW',
    },
    {
      title: 'Placement & Drives',
      desc: 'Manage hiring companies, rounds, and offer letters',
      icon: <WorkOutlineIcon sx={{ fontSize: 36, color: '#7c3aed' }} />,
      path: '/placement',
      permission: 'PLACEMENT_VIEW',
    },
    {
      title: 'Staff Users & Roles',
      desc: 'Create institute accounts, assign roles, and permissions',
      icon: <ManageAccountsIcon sx={{ fontSize: 36, color: '#e11d48' }} />,
      path: '/users',
      permission: 'USER_VIEW',
    },
  ];

  const visibleActions = quickActions.filter((a) => hasPermission(a.permission));

  return (
    <Box>
      {/* Welcome Banner */}
      <Paper
        elevation={0}
        sx={{
          p: 3.5,
          borderRadius: 3,
          background: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 50%, #0369a1 100%)',
          color: '#ffffff',
          mb: 4,
        }}
      >
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2}>
          <Box>
            <Typography variant="h4" fontWeight={700} gutterBottom>
              Welcome back, {user?.fullName || user?.username}!
            </Typography>
            <Typography variant="body1" sx={{ color: '#e0f2fe' }}>
              Institute Student Management & Lifecycle Portal — Session Authenticated
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} flexWrap="wrap">
            {user?.roles?.map((role) => (
              <Chip
                key={role}
                label={role}
                icon={<VerifiedUserIcon style={{ color: '#ffffff' }} />}
                sx={{ bgcolor: 'rgba(255, 255, 255, 0.2)', color: '#ffffff', fontWeight: 600, py: 1 }}
              />
            ))}
          </Stack>
        </Stack>
      </Paper>

      {/* Authorized Modules Grid */}
      <Typography variant="h6" fontWeight={700} color="#0f172a" sx={{ mb: 2 }}>
        Authorized Modules
      </Typography>

      <Grid container spacing={3}>
        {visibleActions.map((action) => (
          <Grid item xs={12} sm={6} md={4} key={action.title}>
            <Card
              sx={{
                height: '100%',
                borderRadius: 3,
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: '0 12px 20px -5px rgba(0, 0, 0, 0.1)',
                },
              }}
            >
              <CardActionArea onClick={() => navigate(action.path)} sx={{ height: '100%', p: 2.5 }}>
                <CardContent sx={{ p: 0 }}>
                  <Box sx={{ mb: 2 }}>{action.icon}</Box>
                  <Typography variant="h6" fontWeight={600} gutterBottom>
                    {action.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {action.desc}
                  </Typography>
                </CardContent>
              </CardActionArea>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};
