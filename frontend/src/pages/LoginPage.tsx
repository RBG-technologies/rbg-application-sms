import React, { useState, useRef, useLayoutEffect } from 'react';
import {
  Box,
  TextField,
  Button,
  Typography,
  Alert,
  IconButton,
  InputAdornment,
  Stack,
  Chip,
  CircularProgress,
  Checkbox,
  FormControlLabel,
  Container,
} from '@mui/material';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import SecurityIcon from '@mui/icons-material/Security';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { CodeExecutionBackground } from '../components/common/CodeExecutionBackground';

export const LoginPage: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [introReady, setIntroReady] = useState(false);

  const emblemRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLDivElement | null>(null);
  const subtitleRef = useRef<HTMLDivElement | null>(null);
  const lineRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setIntroReady(true);
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const items = [
      { el: emblemRef.current, gapBelow: 22 },
      { el: titleRef.current, gapBelow: 10 },
      { el: subtitleRef.current, gapBelow: 16 },
      { el: lineRef.current, gapBelow: 0 },
    ];

    if (items.every((item) => item.el)) {
      const rects = items.map((item) => item.el!.getBoundingClientRect());
      const totalHeight =
        rects.reduce((sum, r) => sum + r.height, 0) +
        items.reduce((sum, item) => sum + item.gapBelow, 0);
      let cursorY = (vh - totalHeight) / 2;
      const scale = vw < 600 ? 1.04 : 1.14;

      items.forEach((item, idx) => {
        const rect = rects[idx];
        const targetCenterY = cursorY + rect.height / 2;
        const currentCenterX = rect.left + rect.width / 2;
        const currentCenterY = rect.top + rect.height / 2;
        const dx = vw / 2 - currentCenterX;
        const dy = targetCenterY - currentCenterY;

        item.el!.style.setProperty('--intro-dx', `${dx}px`);
        item.el!.style.setProperty('--intro-dy', `${dy}px`);
        item.el!.style.setProperty('--intro-scale', `${scale}`);

        cursorY += rect.height + item.gapBelow;
      });
    }

    setIntroReady(true);
  }, []);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setErrorMsg('Please enter both username and password.');
      return;
    }

    setErrorMsg(null);
    setLoading(true);

    try {
      const loginData = await login(username.trim(), password);
      const isStudent =
        loginData.user?.roles?.includes('STUDENT') &&
        !loginData.user?.roles?.some((r) =>
          ['SUPER_ADMIN', 'ADMIN', 'TRAINER', 'ACCOUNTS', 'COUNSELLOR', 'PLACEMENT', 'VIEWER'].includes(r)
        );

      const requestedPath = (location.state as any)?.from?.pathname;
      const defaultDest = isStudent ? '/student-dashboard' : '/dashboard';
      const destination =
        requestedPath && requestedPath !== '/' && requestedPath !== '/dashboard'
          ? requestedPath
          : defaultDest;

      navigate(destination, { replace: true });
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || err.message || 'Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        height: { md: '100vh' },
        maxHeight: { md: '100vh' },
        width: '100%',
        overflowX: 'hidden',
        overflowY: { xs: 'auto', md: 'hidden' },
        position: 'relative',
        bgcolor: '#060913',
        color: '#ffffff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: { xs: 2, sm: 3, md: 4 },
        boxSizing: 'border-box',
        backgroundImage: `
          radial-gradient(circle at 20% 35%, rgba(0, 240, 255, 0.08) 0%, transparent 45%),
          radial-gradient(circle at 80% 30%, rgba(124, 58, 237, 0.12) 0%, transparent 45%),
          radial-gradient(circle at 50% 85%, rgba(37, 99, 235, 0.09) 0%, transparent 55%),
          radial-gradient(circle at 35% 45%, rgba(239, 68, 68, 0.06) 0%, transparent 35%)
        `,
      }}
    >
      {/* Ambient Animated Glow Orbs */}
      <Box
        sx={{
          position: 'absolute',
          top: '-10%',
          left: '12%',
          width: '450px',
          height: '450px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(239, 68, 68, 0.12) 0%, transparent 70%)',
          filter: 'blur(70px)',
          pointerEvents: 'none',
          animation: 'orbFloatRed 14s ease-in-out infinite alternate',
          '@keyframes orbFloatRed': {
            '0%': { transform: 'translate(0, 0) scale(1)' },
            '100%': { transform: 'translate(30px, 40px) scale(1.1)' },
          },
        }}
      />

      <Box
        sx={{
          position: 'absolute',
          top: '25%',
          left: '5%',
          width: '380px',
          height: '380px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(16, 185, 129, 0.12) 0%, transparent 70%)',
          filter: 'blur(75px)',
          pointerEvents: 'none',
          animation: 'orbFloatGreen 16s ease-in-out infinite alternate',
          '@keyframes orbFloatGreen': {
            '0%': { transform: 'translate(0, 0) scale(1)' },
            '100%': { transform: 'translate(40px, -30px) scale(1.1)' },
          },
        }}
      />

      <Box
        sx={{
          position: 'absolute',
          top: '10%',
          right: '10%',
          width: '500px',
          height: '500px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(56, 189, 248, 0.14) 0%, transparent 70%)',
          filter: 'blur(80px)',
          pointerEvents: 'none',
          animation: 'orbFloatBlue 12s ease-in-out infinite alternate',
          '@keyframes orbFloatBlue': {
            '0%': { transform: 'translate(0, 0) scale(1)' },
            '100%': { transform: 'translate(-40px, 40px) scale(1.08)' },
          },
        }}
      />

      {/* Live Animated Code Execution Background (Java & Playwright) */}
      <CodeExecutionBackground />

      {/* Main Two-Column Container - Perfectly Fit, No Scroll */}
      <Container
        maxWidth="lg"
        sx={{
          position: 'relative',
          zIndex: 5,
          py: 0,
        }}
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1.05fr 0.95fr' },
            gap: { xs: 3, md: 6, lg: 8 },
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Left Column: Sci-Fi Materializing Logo & RBG Technologies (starts dead-center, settles into left column) */}
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: { xs: 'center', md: 'flex-start' },
              textAlign: { xs: 'center', md: 'left' },
              pl: { md: 2 },
              opacity: introReady ? 1 : 0,
            }}
          >
            {/* Full-Size Glowing RGB Emblem with Sci-Fi HUD Rings */}
            <Box
              ref={emblemRef}
              sx={{
                position: 'relative',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                mb: 2.5,
                animation: introReady ? 'scifiEmblemCenterSettle 2s cubic-bezier(0.22, 1, 0.36, 1) both' : 'none',
                '@keyframes scifiEmblemCenterSettle': {
                  '0%': {
                    opacity: 0,
                    transform: 'translate(var(--intro-dx, 0px), var(--intro-dy, 0px)) scale(calc(var(--intro-scale, 1) * 0.68))',
                    filter: 'blur(10px) brightness(1.35)',
                  },
                  '20%': {
                    opacity: 1,
                    transform: 'translate(var(--intro-dx, 0px), var(--intro-dy, 0px)) scale(var(--intro-scale, 1))',
                    filter: 'blur(0px) brightness(1.15)',
                  },
                  '58%': {
                    opacity: 1,
                    transform: 'translate(var(--intro-dx, 0px), var(--intro-dy, 0px)) scale(var(--intro-scale, 1))',
                    filter: 'blur(0px) brightness(1.06)',
                  },
                  '100%': {
                    opacity: 1,
                    transform: 'translate(0px, 0px) scale(1)',
                    filter: 'blur(0px) brightness(1)',
                  },
                },
                '@media (prefers-reduced-motion: reduce)': {
                  animation: 'none',
                },
              }}
            >
              {/* Expanding Sci-Fi Boot Shockwave Ring */}
              <Box
                sx={{
                  position: 'absolute',
                  width: { xs: 164, sm: 196, md: 216 },
                  height: { xs: 164, sm: 196, md: 216 },
                  borderRadius: '50%',
                  border: '1.5px solid rgba(56, 189, 248, 0.7)',
                  pointerEvents: 'none',
                  animation: 'scifiPulseWave 1.4s cubic-bezier(0.16, 1, 0.3, 1) 0.15s both',
                  '@keyframes scifiPulseWave': {
                    '0%': { transform: 'scale(0.65)', opacity: 0.9 },
                    '100%': { transform: 'scale(1.48)', opacity: 0 },
                  },
                }}
              />

              {/* Outer Rotating Sci-Fi Dashed HUD Orbit */}
              <Box
                sx={{
                  position: 'absolute',
                  width: { xs: 178, sm: 210, md: 232 },
                  height: { xs: 178, sm: 210, md: 232 },
                  borderRadius: '50%',
                  border: '1.5px dashed rgba(56, 189, 248, 0.42)',
                  pointerEvents: 'none',
                  animation: 'hudSpinCW 20s linear infinite, hudRingFadeIn 0.9s ease-out both',
                  '@keyframes hudSpinCW': {
                    '0%': { transform: 'rotate(0deg)' },
                    '100%': { transform: 'rotate(360deg)' },
                  },
                  '@keyframes hudRingFadeIn': {
                    '0%': { opacity: 0 },
                    '100%': { opacity: 1 },
                  },
                }}
              />

              {/* Inner Counter-Rotating RGB Energy Arc Ring */}
              <Box
                sx={{
                  position: 'absolute',
                  width: { xs: 164, sm: 196, md: 216 },
                  height: { xs: 164, sm: 196, md: 216 },
                  borderRadius: '50%',
                  borderTop: '2px solid rgba(56, 189, 248, 0.85)',
                  borderRight: '2px solid rgba(16, 185, 129, 0.65)',
                  borderBottom: '2px solid transparent',
                  borderLeft: '2px solid rgba(239, 68, 68, 0.65)',
                  pointerEvents: 'none',
                  filter: 'drop-shadow(0 0 6px rgba(56, 189, 248, 0.5))',
                  animation: 'hudSpinCCW 11s linear infinite',
                  '@keyframes hudSpinCCW': {
                    '0%': { transform: 'rotate(360deg)' },
                    '100%': { transform: 'rotate(0deg)' },
                  },
                }}
              />

              {/* Pulsing neon glow aura */}
              <Box
                sx={{
                  position: 'absolute',
                  width: { xs: 170, sm: 200, md: 220 },
                  height: { xs: 170, sm: 200, md: 220 },
                  borderRadius: '50%',
                  background: 'radial-gradient(circle, rgba(56, 189, 248, 0.35) 0%, rgba(124, 58, 237, 0.18) 50%, transparent 75%)',
                  filter: 'blur(28px)',
                  animation: 'neonPulse 4s ease-in-out infinite alternate',
                  '@keyframes neonPulse': {
                    '0%': { transform: 'scale(0.95)', opacity: 0.7 },
                    '100%': { transform: 'scale(1.1)', opacity: 1 },
                  },
                }}
              />

              {/* The high-tech glowing emblem */}
              <Box
                component="img"
                src="/rbg-emblem.png"
                alt="RBG Technologies Logo"
                sx={{
                  width: { xs: 150, sm: 180, md: 200 },
                  height: { xs: 150, sm: 180, md: 200 },
                  borderRadius: '50%',
                  objectFit: 'cover',
                  position: 'relative',
                  zIndex: 2,
                  boxShadow: '0 0 40px rgba(56, 189, 248, 0.5), 0 0 80px rgba(37, 99, 235, 0.25)',
                  border: '2px solid rgba(56, 189, 248, 0.45)',
                  animation: 'emblemIgnition 1s cubic-bezier(0.16, 1, 0.3, 1) both',
                  '@keyframes emblemIgnition': {
                    '0%': {
                      transform: 'scale(0.62) rotate(-28deg)',
                      boxShadow: '0 0 70px rgba(56, 189, 248, 0.9), 0 0 120px rgba(124, 58, 237, 0.6)',
                    },
                    '100%': {
                      transform: 'scale(1) rotate(0deg)',
                      boxShadow: '0 0 40px rgba(56, 189, 248, 0.5), 0 0 80px rgba(37, 99, 235, 0.25)',
                    },
                  },
                  transition: 'transform 0.4s ease',
                  '&:hover': {
                    transform: 'scale(1.03)',
                  },
                }}
              />
            </Box>

            {/* Sci-Fi Holographic Brand Typography */}
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: { xs: 'center', md: 'flex-start' } }}>
              <Box
                ref={titleRef}
                sx={{
                  width: 'fit-content',
                  animation: introReady ? 'scifiTitleCenterSettle 2s cubic-bezier(0.22, 1, 0.36, 1) both' : 'none',
                  '@keyframes scifiTitleCenterSettle': {
                    '0%': {
                      opacity: 0,
                      transform: 'translate(var(--intro-dx, 0px), var(--intro-dy, 0px)) scale(var(--intro-scale, 1))',
                      filter: 'blur(8px)',
                      textShadow: '0 0 28px rgba(56, 189, 248, 0.95)',
                    },
                    '10%': {
                      opacity: 0,
                      transform: 'translate(var(--intro-dx, 0px), calc(var(--intro-dy, 0px) + 12px)) scale(calc(var(--intro-scale, 1) * 0.96))',
                      filter: 'blur(8px)',
                      textShadow: '0 0 28px rgba(56, 189, 248, 0.95)',
                    },
                    '30%': {
                      opacity: 1,
                      transform: 'translate(var(--intro-dx, 0px), var(--intro-dy, 0px)) scale(var(--intro-scale, 1))',
                      filter: 'blur(0px)',
                      textShadow: '0 0 18px rgba(56, 189, 248, 0.55)',
                    },
                    '58%': {
                      opacity: 1,
                      transform: 'translate(var(--intro-dx, 0px), var(--intro-dy, 0px)) scale(var(--intro-scale, 1))',
                      filter: 'blur(0px)',
                      textShadow: '0 0 8px rgba(56, 189, 248, 0.25)',
                    },
                    '100%': {
                      opacity: 1,
                      transform: 'translate(0px, 0px) scale(1)',
                      filter: 'blur(0px)',
                      textShadow: '0 0 0 transparent',
                    },
                  },
                  '@media (prefers-reduced-motion: reduce)': {
                    animation: 'none',
                  },
                }}
              >
                <Typography
                  variant="h2"
                  sx={{
                    fontWeight: 900,
                    letterSpacing: -0.5,
                    fontSize: { xs: '2.2rem', sm: '2.8rem', md: '3.2rem' },
                    lineHeight: 1.1,
                    color: '#ffffff',
                    whiteSpace: { sm: 'nowrap' },
                  }}
                >
                  RBG{' '}
                  <Box
                    component="span"
                    sx={{
                      fontWeight: 300,
                      letterSpacing: { xs: 2, sm: 3 },
                      color: '#e2e8f0',
                    }}
                  >
                    TECHNOLOGIES
                  </Box>
                </Typography>
              </Box>

              <Box
                ref={subtitleRef}
                sx={{
                  width: 'fit-content',
                  animation: introReady ? 'scifiSubCenterSettle 2s cubic-bezier(0.22, 1, 0.36, 1) both' : 'none',
                  '@keyframes scifiSubCenterSettle': {
                    '0%': {
                      opacity: 0,
                      transform: 'translate(var(--intro-dx, 0px), calc(var(--intro-dy, 0px) + 10px)) scale(var(--intro-scale, 1))',
                    },
                    '18%': {
                      opacity: 0,
                      transform: 'translate(var(--intro-dx, 0px), calc(var(--intro-dy, 0px) + 10px)) scale(var(--intro-scale, 1))',
                    },
                    '36%': {
                      opacity: 1,
                      transform: 'translate(var(--intro-dx, 0px), var(--intro-dy, 0px)) scale(var(--intro-scale, 1))',
                      textShadow: '0 0 14px rgba(56, 189, 248, 0.7)',
                    },
                    '58%': {
                      opacity: 1,
                      transform: 'translate(var(--intro-dx, 0px), var(--intro-dy, 0px)) scale(var(--intro-scale, 1))',
                      textShadow: '0 0 0 transparent',
                    },
                    '100%': {
                      opacity: 1,
                      transform: 'translate(0px, 0px) scale(1)',
                      textShadow: '0 0 0 transparent',
                    },
                  },
                  '@media (prefers-reduced-motion: reduce)': {
                    animation: 'none',
                  },
                }}
              >
                <Typography
                  variant="subtitle1"
                  sx={{
                    fontWeight: 600,
                    letterSpacing: { xs: 3, sm: 4 },
                    color: '#94a3b8',
                    fontSize: { xs: '0.8rem', sm: '0.95rem' },
                    mt: 0.75,
                    textTransform: 'uppercase',
                  }}
                >
                  Student Management System
                </Typography>
              </Box>

              {/* Sci-Fi Tri-Color Laser Accent Line */}
              <Box
                ref={lineRef}
                sx={{
                  width: { xs: 120, sm: 150 },
                  height: '3px',
                  borderRadius: '2px',
                  mt: 1.75,
                  mx: { xs: 'auto', md: '0' },
                  background: 'linear-gradient(90deg, #ef4444 0%, #3b82f6 50%, #10b981 100%)',
                  boxShadow: '0 0 10px rgba(59, 130, 246, 0.5)',
                  animation: introReady ? 'scifiLineCenterSettle 2s cubic-bezier(0.22, 1, 0.36, 1) both' : 'none',
                  '@keyframes scifiLineCenterSettle': {
                    '0%': {
                      opacity: 0,
                      transform: 'translate(var(--intro-dx, 0px), var(--intro-dy, 0px)) scaleX(0)',
                    },
                    '22%': {
                      opacity: 0,
                      transform: 'translate(var(--intro-dx, 0px), var(--intro-dy, 0px)) scaleX(0)',
                    },
                    '40%': {
                      opacity: 1,
                      transform: 'translate(var(--intro-dx, 0px), var(--intro-dy, 0px)) scaleX(1.1)',
                    },
                    '58%': {
                      opacity: 1,
                      transform: 'translate(var(--intro-dx, 0px), var(--intro-dy, 0px)) scaleX(1.1)',
                    },
                    '100%': {
                      opacity: 1,
                      transform: 'translate(0px, 0px) scaleX(1)',
                    },
                  },
                  '@media (prefers-reduced-motion: reduce)': {
                    animation: 'none',
                  },
                }}
              />
            </Box>
          </Box>

          {/* Right Column: Clean & Compact Glassmorphic Sign-In Card (materializes as logo settles) */}
          <Box
            sx={{
              display: 'flex',
              justifyContent: { xs: 'center', md: 'flex-end' },
              width: '100%',
              animation: 'loginCardMaterialize 0.75s cubic-bezier(0.22, 1, 0.36, 1) 1.2s both',
              '@keyframes loginCardMaterialize': {
                '0%': {
                  opacity: 0,
                  transform: 'translateY(22px) scale(0.96)',
                  filter: 'blur(6px)',
                },
                '100%': {
                  opacity: 1,
                  transform: 'translateY(0) scale(1)',
                  filter: 'blur(0px)',
                },
              },
              '@media (prefers-reduced-motion: reduce)': {
                animation: 'none',
              },
            }}
          >
            <Box
              sx={{
                width: '100%',
                maxWidth: 380,
                borderRadius: 3.5,
                p: { xs: 2.5, sm: 3.5 },
                background: 'rgba(15, 23, 42, 0.65)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                boxShadow: `
                  0 20px 50px -10px rgba(0, 0, 0, 0.7),
                  inset 0 1px 1px rgba(255, 255, 255, 0.15),
                  0 0 30px rgba(56, 189, 248, 0.1)
                `,
                position: 'relative',
                overflow: 'hidden',
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: '2.5px',
                  background: 'linear-gradient(90deg, #38bdf8 0%, #818cf8 50%, #c084fc 100%)',
                },
              }}
            >
              {/* Header inside Card */}
              <Box sx={{ mb: 2.5 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: 700,
                      color: '#38bdf8',
                      letterSpacing: 1.5,
                      fontSize: '0.7rem',
                    }}
                  >
                    WELCOME BACK
                  </Typography>

                  <Chip
                    size="small"
                    icon={<SecurityIcon sx={{ fontSize: '12px !important', color: '#93c5fd' }} />}
                    label="Secure"
                    sx={{
                      bgcolor: 'rgba(30, 58, 138, 0.35)',
                      color: '#bfdbfe',
                      border: '1px solid rgba(59, 130, 246, 0.25)',
                      fontSize: '0.65rem',
                      fontWeight: 600,
                      height: 20,
                    }}
                  />
                </Stack>

                <Typography
                  variant="h5"
                  sx={{
                    fontWeight: 800,
                    letterSpacing: -0.3,
                    color: '#ffffff',
                    lineHeight: 1.2,
                  }}
                >
                  Sign In
                </Typography>
                <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                  to your RBG account
                </Typography>
              </Box>

              {/* Error Alert */}
              {errorMsg && (
                <Alert
                  severity="error"
                  variant="filled"
                  sx={{
                    mb: 2,
                    py: 0.5,
                    borderRadius: 2,
                    bgcolor: 'rgba(239, 68, 68, 0.2)',
                    color: '#fca5a5',
                    border: '1px solid rgba(239, 68, 68, 0.4)',
                    backdropFilter: 'blur(8px)',
                    fontSize: '0.75rem',
                  }}
                >
                  {errorMsg}
                </Alert>
              )}

              {/* Compact Form */}
              <form className="dark-auth-form" onSubmit={handleSubmit}>
                <Stack spacing={2}>
                  {/* Username Field */}
                  <Box>
                    <Typography
                      variant="caption"
                      sx={{ color: '#94a3b8', fontWeight: 600, mb: 0.5, display: 'block', fontSize: '0.72rem' }}
                    >
                      Username or Email
                    </Typography>
                    <TextField
                      id="username-input"
                      name="username"
                      placeholder="Enter username"
                      size="small"
                      fullWidth
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      autoComplete="username"
                      autoFocus
                      disabled={loading}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <PersonOutlineIcon sx={{ color: '#64748b', fontSize: 18 }} />
                          </InputAdornment>
                        ),
                      }}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          bgcolor: 'rgba(15, 23, 42, 0.6)',
                          borderRadius: 2,
                          color: '#ffffff',
                          fontSize: '0.875rem',
                          height: 40,
                          '& input': {
                            color: '#ffffff',
                            '&:-webkit-autofill': {
                              WebkitBoxShadow: '0 0 0 1000px #0f172a inset !important',
                              boxShadow: '0 0 0 1000px #0f172a inset !important',
                              WebkitTextFillColor: '#ffffff !important',
                              caretColor: '#ffffff !important',
                              transition: 'background-color 5000s ease-in-out 0s',
                            },
                          },
                          '& fieldset': {
                            borderColor: 'rgba(255, 255, 255, 0.15)',
                          },
                          '&:hover fieldset': {
                            borderColor: 'rgba(56, 189, 248, 0.5)',
                          },
                          '&.Mui-focused fieldset': {
                            borderColor: '#38bdf8',
                            boxShadow: '0 0 10px rgba(56, 189, 248, 0.25)',
                          },
                        },
                      }}
                    />
                  </Box>

                  {/* Password Field */}
                  <Box>
                    <Typography
                      variant="caption"
                      sx={{ color: '#94a3b8', fontWeight: 600, mb: 0.5, display: 'block', fontSize: '0.72rem' }}
                    >
                      Password
                    </Typography>
                    <TextField
                      id="password-input"
                      name="password"
                      placeholder="••••••••"
                      type={showPassword ? 'text' : 'password'}
                      size="small"
                      fullWidth
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                      disabled={loading}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <LockOutlinedIcon sx={{ color: '#64748b', fontSize: 18 }} />
                          </InputAdornment>
                        ),
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              aria-label="toggle password visibility"
                              onClick={() => setShowPassword(!showPassword)}
                              edge="end"
                              size="small"
                              sx={{ color: '#94a3b8' }}
                            >
                              {showPassword ? <VisibilityOff sx={{ fontSize: 18 }} /> : <Visibility sx={{ fontSize: 18 }} />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          bgcolor: 'rgba(15, 23, 42, 0.6)',
                          borderRadius: 2,
                          color: '#ffffff',
                          fontSize: '0.875rem',
                          height: 40,
                          '& input': {
                            color: '#ffffff',
                            '&:-webkit-autofill': {
                              WebkitBoxShadow: '0 0 0 1000px #0f172a inset !important',
                              boxShadow: '0 0 0 1000px #0f172a inset !important',
                              WebkitTextFillColor: '#ffffff !important',
                              caretColor: '#ffffff !important',
                              transition: 'background-color 5000s ease-in-out 0s',
                            },
                          },
                          '& fieldset': {
                            borderColor: 'rgba(255, 255, 255, 0.15)',
                          },
                          '&:hover fieldset': {
                            borderColor: 'rgba(56, 189, 248, 0.5)',
                          },
                          '&.Mui-focused fieldset': {
                            borderColor: '#38bdf8',
                            boxShadow: '0 0 10px rgba(56, 189, 248, 0.25)',
                          },
                        },
                      }}
                    />
                  </Box>

                  {/* Remember Me & Forgot Password */}
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          size="small"
                          sx={{
                            color: '#475569',
                            p: 0.5,
                            '&.Mui-checked': { color: '#38bdf8' },
                          }}
                        />
                      }
                      label={<Typography variant="caption" sx={{ color: '#94a3b8', fontSize: '0.72rem' }}>Remember me</Typography>}
                    />

                    <Typography
                      variant="caption"
                      sx={{
                        color: '#38bdf8',
                        cursor: 'pointer',
                        fontWeight: 600,
                        fontSize: '0.72rem',
                        '&:hover': { textDecoration: 'underline' },
                      }}
                      onClick={() => setErrorMsg('Contact your administrator to reset credentials.')}
                    >
                      Forgot password?
                    </Typography>
                  </Stack>

                  {/* Compact Gradient Submit Button */}
                  <Button
                    id="login-button"
                    type="submit"
                    variant="contained"
                    fullWidth
                    disabled={loading}
                    endIcon={
                      loading ? <CircularProgress size={16} color="inherit" /> : <ArrowForwardIcon sx={{ fontSize: 18 }} />
                    }
                    sx={{
                      py: 1.1,
                      borderRadius: 2.5,
                      background: 'linear-gradient(90deg, #0284c7 0%, #2563eb 50%, #7c3aed 100%)',
                      color: '#ffffff',
                      fontWeight: 700,
                      fontSize: '0.9rem',
                      textTransform: 'none',
                      letterSpacing: 0.4,
                      boxShadow: '0 4px 18px rgba(37, 99, 235, 0.35)',
                      transition: 'all 0.25s ease',
                      '&:hover': {
                        background: 'linear-gradient(90deg, #0369a1 0%, #1d4ed8 50%, #6d28d9 100%)',
                        boxShadow: '0 6px 24px rgba(37, 99, 235, 0.55)',
                        transform: 'translateY(-1px)',
                      },
                    }}
                  >
                    {loading ? 'Authenticating...' : 'Sign In'}
                  </Button>
                </Stack>
              </form>
            </Box>
          </Box>
        </Box>
      </Container>
    </Box>
  );
};
