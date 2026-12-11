import React from 'react';
import { Box, Typography, Button, Paper } from '@mui/material';
import GppBadIcon from '@mui/icons-material/GppBad';
import { useNavigate } from 'react-router-dom';

export const UnauthorizedPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '70vh',
      }}
    >
      <Paper
        elevation={2}
        sx={{
          p: 5,
          textAlign: 'center',
          maxWidth: 480,
          borderRadius: 3,
        }}
      >
        <GppBadIcon sx={{ fontSize: 72, color: 'error.main', mb: 2 }} />
        <Typography variant="h4" fontWeight={700} gutterBottom color="var(--rbg-text-primary)">
          403 — Access Denied
        </Typography>
        <Typography variant="body1" color="text.secondary" paragraph>
          You do not have permission to perform this action or view this resource. Contact your institute administrator if you require access.
        </Typography>
        <Button
          variant="contained"
          onClick={() => navigate('/dashboard')}
          sx={{ mt: 2, bgcolor: '#1e40af', '&:hover': { bgcolor: '#1e3a8a' }, px: 3, py: 1 }}
        >
          Back to Dashboard
        </Button>
      </Paper>
    </Box>
  );
};
