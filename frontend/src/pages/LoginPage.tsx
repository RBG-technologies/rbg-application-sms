import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Alert,
  IconButton,
  InputAdornment,
  Stack,
  Divider,
  Chip,
  CircularProgress,
} from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as any)?.from?.pathname || '/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setErrorMsg('Please enter both username and password.');
      return;
    }

    setErrorMsg(null);
    setLoading(true);

    try {
      await login(username.trim(), password);
      navigate(from, { replace: true });
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || err.message || 'Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (user: string, pass: string) => {
    setUsername(user);
    setPassword(pass);
    setErrorMsg(null);
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: '#0f172a', // Deep slate navy background
        p: 2,
      }}
    >
      <Card
        sx={{
          maxWidth: 440,
          width: '100%',
          borderRadius: 3,
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.2)',
          bgcolor: '#ffffff',
          overflow: 'hidden',
        }}
      >
        {/* Header Banner */}
        <Box sx={{ bgcolor: '#1e40af', py: 3.5, px: 3, textAlign: 'center', color: '#ffffff' }}>
          <SchoolIcon sx={{ fontSize: 44, color: '#38bdf8', mb: 1 }} />
          <Typography variant="h5" fontWeight={700} letterSpacing={0.5}>
            RBG INSTITUTE
          </Typography>
          <Typography variant="body2" sx={{ color: '#bfdbfe', mt: 0.5 }}>
            Student Management System
          </Typography>
        </Box>

        <CardContent sx={{ p: 4 }}>
          {errorMsg && (
            <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
              {errorMsg}
            </Alert>
          )}

          <form onSubmit={handleSubmit}>
            <Stack spacing={2.5}>
              <TextField
                id="username-input"
                label="Username or Email"
                variant="outlined"
                fullWidth
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                autoFocus
                disabled={loading}
              />

              <TextField
                id="password-input"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                variant="outlined"
                fullWidth
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                disabled={loading}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label="toggle password visibility"
                        onClick={() => setShowPassword(!showPassword)}
                        edge="end"
                      >
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />

              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={loading}
                startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <LockOutlinedIcon />}
                sx={{
                  py: 1.4,
                  bgcolor: '#1e40af',
                  fontWeight: 600,
                  fontSize: '1rem',
                  borderRadius: 2,
                  '&:hover': { bgcolor: '#1e3a8a' },
                }}
              >
                {loading ? 'Authenticating...' : 'Sign In'}
              </Button>
            </Stack>
          </form>

          {/* Quick Demo Credentials */}
          <Divider sx={{ my: 3 }}>
            <Typography variant="caption" color="text.secondary">
              DEMO CREDENTIALS (PASSWORD: Admin@123)
            </Typography>
          </Divider>

          <Stack direction="row" spacing={1} justifyContent="center" flexWrap="wrap" gap={1}>
            <Chip
              label="Super Admin"
              size="small"
              onClick={() => handleQuickFill('admin', 'Admin@123')}
              sx={{ cursor: 'pointer', bgcolor: '#e0e7ff', color: '#3730a3', fontWeight: 600 }}
            />
            <Chip
              label="Trainer (John)"
              size="small"
              onClick={() => handleQuickFill('john', 'Admin@123')}
              sx={{ cursor: 'pointer', bgcolor: '#ecfdf5', color: '#065f46', fontWeight: 600 }}
            />
            <Chip
              label="Accounts (Priya)"
              size="small"
              onClick={() => handleQuickFill('priya', 'Admin@123')}
              sx={{ cursor: 'pointer', bgcolor: '#fef3c7', color: '#92400e', fontWeight: 600 }}
            />
            <Chip
              label="Placement (Rahul)"
              size="small"
              onClick={() => handleQuickFill('rahul', 'Admin@123')}
              sx={{ cursor: 'pointer', bgcolor: '#fce7f3', color: '#9d174d', fontWeight: 600 }}
            />
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
};
