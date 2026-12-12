import React, { useState, useRef } from 'react';
import {
  Alert,
  AppBar,
  Box,
  Button,
  CircularProgress,
  CssBaseline,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  TextField,
  Toolbar,
  Tooltip,
  Typography,
  Avatar,
  Menu,
  MenuItem,
  Chip,
  Stack,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DashboardIcon from '@mui/icons-material/Dashboard';
import SchoolIcon from '@mui/icons-material/School';
import PeopleIcon from '@mui/icons-material/People';
import ClassIcon from '@mui/icons-material/Class';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import PaymentsIcon from '@mui/icons-material/Payments';
import AssessmentIcon from '@mui/icons-material/Assessment';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import SettingsIcon from '@mui/icons-material/Settings';
import HistoryIcon from '@mui/icons-material/History';
import LogoutIcon from '@mui/icons-material/Logout';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import QuizIcon from '@mui/icons-material/Quiz';
import PlayCircleOutlineIcon from '@mui/icons-material/PlayCircleOutline';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import NotificationsIcon from '@mui/icons-material/Notifications';
import CampaignIcon from '@mui/icons-material/Campaign';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import EventNoteIcon from '@mui/icons-material/EventNote';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import LibraryBooksIcon from '@mui/icons-material/LibraryBooks';
import AssignmentIcon from '@mui/icons-material/Assignment';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { authApi } from '../api/authApi';
import { GlobalStudentSearch } from '../components/common/GlobalStudentSearch';
import { NotificationBell } from '../components/notifications/NotificationBell';

const DRAWER_WIDTH = 250;

interface NavItem {
  text: string;
  icon: React.ReactElement;
  path: string;
  permission?: string;
  requiredRole?: string;
  hideForStaff?: boolean;
  hideForStudent?: boolean;
}

export const MainLayout: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLButtonElement | null>(null);

  const { user, logout, hasPermission, hasRole, refreshUser } = useAuth();
  const { isDark, toggleTheme } = useThemeMode();
  const [pwCurrent, setPwCurrent] = useState('');
  const [pwNew, setPwNew] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSubmitting, setPwSubmitting] = useState(false);

  const handleForcedPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwCurrent || !pwNew || !pwConfirm) {
      setPwError('All password fields are required.');
      return;
    }
    if (pwNew.length < 8) {
      setPwError('New password must be at least 8 characters long.');
      return;
    }
    if (pwNew !== pwConfirm) {
      setPwError('New password and confirmation do not match.');
      return;
    }
    setPwError(null);
    setPwSubmitting(true);
    try {
      await authApi.changePassword(pwCurrent, pwNew);
      setPwCurrent('');
      setPwNew('');
      setPwConfirm('');
      await refreshUser();
    } catch (err: any) {
      setPwError(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setPwSubmitting(false);
    }
  };
  const isStudentOnly = Boolean(
    user?.roles?.includes('STUDENT') &&
      !user?.roles?.some((r) =>
        ['SUPER_ADMIN', 'ADMIN', 'TRAINER', 'ACCOUNTS', 'COUNSELLOR', 'PLACEMENT', 'VIEWER'].includes(r)
      )
  );
  const navigate = useNavigate();
  const location = useLocation();

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleMenuOpen = () => {
    setMenuOpen(true);
  };

  const handleMenuClose = () => {
    setMenuOpen(false);
  };

  const handleLogout = async () => {
    handleMenuClose();
    await logout();
    navigate('/login');
  };

  const navItems: NavItem[] = [
    { text: 'Dashboard', icon: <DashboardIcon />, path: '/dashboard', permission: 'DASHBOARD_VIEW', hideForStudent: true },
    { text: 'Dashboard', icon: <DashboardIcon />, path: '/student-dashboard', permission: 'STUDENT_PORTAL_VIEW', hideForStaff: true },
    { text: 'Materials', icon: <MenuBookIcon />, path: '/materials', permission: 'MATERIAL_VIEW', hideForStaff: true },
    { text: 'Material Management', icon: <LibraryBooksIcon />, path: '/materials-admin', requiredRole: 'SUPER_ADMIN' },
    { text: 'Students', icon: <PeopleIcon />, path: '/students', permission: 'STUDENT_VIEW', hideForStudent: true },
    { text: 'Follow-ups', icon: <EventNoteIcon />, path: '/follow-ups', permission: 'FOLLOW_UP_VIEW', hideForStudent: true },
    { text: 'Courses', icon: <SchoolIcon />, path: '/courses', permission: 'COURSE_VIEW', hideForStudent: true },
    { text: 'Batches', icon: <ClassIcon />, path: '/batches', permission: 'BATCH_VIEW', hideForStudent: true },
    { text: 'Attendance', icon: <EventAvailableIcon />, path: '/attendance', permission: 'ATTENDANCE_VIEW', hideForStudent: true },
    { text: 'Question Bank', icon: <QuizIcon />, path: '/question-bank', permission: 'QUESTION_VIEW', hideForStudent: true },
    { text: 'Exams', icon: <AssessmentIcon />, path: '/exams', permission: 'EXAM_VIEW', hideForStudent: true },
    { text: 'Learning Hub', icon: <CalendarMonthIcon />, path: '/staff-learning-hub', permission: 'SUPPORT_MANAGE', hideForStudent: true },
    { text: 'Student Support', icon: <SupportAgentIcon />, path: '/support-desk', permission: 'SUPPORT_MANAGE', hideForStudent: true },
    { text: 'My Exams', icon: <PlayCircleOutlineIcon />, path: '/my-exams', permission: 'STUDENT_EXAM_TAKE', hideForStaff: true },
    { text: 'My Results', icon: <EmojiEventsIcon />, path: '/my-results', permission: 'STUDENT_EXAM_TAKE', hideForStaff: true },
    { text: 'Assignments', icon: <AssignmentIcon />, path: '/my-assignments', permission: 'ASSIGNMENT_SUBMIT', hideForStaff: true },
    { text: 'Fees', icon: <PaymentsIcon />, path: '/fees', permission: 'FEE_VIEW', hideForStudent: true },
    { text: 'Payments', icon: <ReceiptLongIcon />, path: '/payments', permission: 'PAYMENT_VIEW', hideForStudent: true },
    { text: 'My Fees', icon: <AccountBalanceWalletIcon />, path: '/my-fees', permission: 'STUDENT_FEE_VIEW', hideForStaff: true },
    { text: 'Eligibility', icon: <FactCheckIcon />, path: '/eligibility', permission: 'ELIGIBILITY_VIEW', hideForStudent: true },
    { text: 'Reports', icon: <AssessmentIcon />, path: '/reports', permission: 'REPORT_VIEW', hideForStudent: true },
    { text: 'Notifications', icon: <NotificationsIcon />, path: '/notifications', permission: 'NOTIFICATION_VIEW' },
    { text: 'Announcements', icon: <CampaignIcon />, path: '/announcements', permission: 'ANNOUNCEMENT_VIEW' },
    { text: 'Help & Support', icon: <SupportAgentIcon />, path: '/support', permission: 'STUDENT_SUPPORT_CREATE', hideForStaff: true },
    { text: 'Fee Reminders', icon: <ReceiptLongIcon />, path: '/fee-reminders', permission: 'FEE_VIEW', hideForStudent: true },
    { text: 'Attendance Alerts', icon: <WarningAmberIcon />, path: '/low-attendance', permission: 'ATTENDANCE_VIEW', hideForStudent: true },
    { text: 'Users', icon: <ManageAccountsIcon />, path: '/users', permission: 'USER_VIEW', hideForStudent: true },
    { text: 'Settings', icon: <SettingsIcon />, path: '/settings', permission: 'SYSTEM_SETTINGS', hideForStudent: true },
    { text: 'Audit Logs', icon: <HistoryIcon />, path: '/audit-logs', permission: 'AUDIT_LOG_VIEW', hideForStudent: true },
  ];

  const visibleNavItems = navItems.filter((item) => {
    if (item.hideForStudent && isStudentOnly) return false;
    if (item.hideForStaff && !isStudentOnly) return false;
    if (item.requiredRole && !hasRole(item.requiredRole)) return false;
    if (item.permission && !hasPermission(item.permission)) return false;
    return true;
  });

  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Drawer Header */}
      <Toolbar sx={{ px: 2, bgcolor: '#0f172a', color: '#ffffff', minHeight: 64, justifyContent: 'center' }}>
        <Box
          component="img"
          src="/rbg-emblem.png"
          alt="RBG Technologies Logo"
          sx={{
            width: 46,
            height: 46,
            borderRadius: '50%',
            objectFit: 'cover',
            border: '2px solid rgba(56, 189, 248, 0.45)',
            boxShadow: '0 0 14px rgba(56, 189, 248, 0.3)',
            flexShrink: 0,
          }}
        />
      </Toolbar>
      <Divider />

      {/* Navigation List */}
      <List sx={{ flexGrow: 1, pt: 1 }}>
        {visibleNavItems.map((item) => {
          const selected = location.pathname === item.path;
          return (
            <ListItem key={item.text} disablePadding sx={{ px: 1, py: 0.25 }}>
              <ListItemButton
                onClick={() => {
                  navigate(item.path);
                  if (isMobile) setMobileOpen(false);
                }}
                selected={selected}
                sx={{
                  borderRadius: 2,
                  '&.Mui-selected': {
                    bgcolor: '#1e40af',
                    color: '#ffffff',
                    '& .MuiListItemIcon-root': {
                      color: '#ffffff',
                    },
                    '&:hover': {
                      bgcolor: '#1e3a8a',
                    },
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 40, color: selected ? '#ffffff' : '#64748b' }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.text}
                  primaryTypographyProps={{
                    fontSize: '0.875rem',
                    fontWeight: selected ? 600 : 500,
                  }}
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Divider />

      {/* User Info Bar in Sidebar Bottom */}
      <Box sx={{ p: 2, bgcolor: 'var(--rbg-bg-subtle)' }}>
        <Typography variant="caption" color="text.secondary">
          Logged in as:
        </Typography>
        <Typography variant="body2" fontWeight={600} noWrap>
          {user?.fullName || user?.username}
        </Typography>
        <Stack direction="row" spacing={0.5} sx={{ mt: 0.5, flexWrap: 'wrap', gap: 0.5 }}>
          {user?.roles?.slice(0, 2).map((role) => (
            <Chip key={role} label={role} size="small" color="primary" variant="outlined" sx={{ fontSize: '0.65rem' }} />
          ))}
        </Stack>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'var(--rbg-bg-app)' }}>
      <CssBaseline />

      {/* Top Navbar */}
      <AppBar
        position="fixed"
        sx={{
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          ml: { md: `${DRAWER_WIDTH}px` },
          bgcolor: 'var(--rbg-bg-surface)',
          color: 'var(--rbg-text-primary)',
          boxShadow: isDark ? '0 1px 3px 0 rgba(0, 0, 0, 0.4)' : '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
          borderBottom: '1px solid var(--rbg-border)',
          '@media print': {
            display: 'none !important',
          },
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between' }}>
          <IconButton
            color="inherit"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>

          <Typography
            variant="h6"
            noWrap
            component="div"
            fontWeight={600}
            sx={{
              fontSize: { xs: '1.05rem', sm: '1.25rem' },
              flexGrow: { xs: 1, sm: 0 },
              minWidth: 0,
              mr: 1,
            }}
          >
            {location.pathname === '/profile'
              ? 'My Profile'
              : navItems.find((n) => n.path === location.pathname)?.text ||
                (location.pathname.startsWith('/students/new')
                  ? 'Add Student'
                  : location.pathname.startsWith('/students/')
                  ? 'Student Profile'
                  : location.pathname.startsWith('/exams/')
                  ? 'Exams'
                  : location.pathname.startsWith('/fees/')
                  ? 'Fees & Payments'
                  : location.pathname.startsWith('/payments/')
                  ? 'Payment Receipt'
                  : location.pathname.startsWith('/question-bank/')
                  ? 'Question Bank'
                  : 'RBG Technologies')}
          </Typography>

          {/* Quick Global Student Search */}
          {hasPermission('STUDENT_VIEW') && (
            <Box sx={{ mx: 2, display: { xs: 'none', sm: 'block' }, minWidth: 0 }}>
              <GlobalStudentSearch />
            </Box>
          )}

          <Stack direction="row" spacing={{ xs: 0.75, sm: 1.5 }} alignItems="center" sx={{ flexShrink: 0, ml: 'auto' }}>
            <Tooltip title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
              <IconButton
                aria-label="toggle color mode"
                onClick={toggleTheme}
                size="small"
                sx={{
                  bgcolor: 'var(--rbg-bg-subtle)',
                  border: '1px solid var(--rbg-border)',
                  color: isDark ? '#fbbf24' : '#334155',
                  '&:hover': { bgcolor: 'var(--rbg-bg-muted)' },
                }}
              >
                {isDark ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
              </IconButton>
            </Tooltip>
            <NotificationBell />
            {user?.roles?.[0] && (
              <Chip
                label={user.roles[0]}
                size="small"
                sx={{
                  bgcolor: 'var(--rbg-bg-subtle)',
                  color: 'var(--rbg-text-primary)',
                  border: '1px solid var(--rbg-border-strong)',
                  fontWeight: 600,
                  fontSize: { xs: '0.68rem', sm: '0.75rem' },
                  maxWidth: { xs: 112, sm: 'none' },
                }}
              />
            )}
            <IconButton
              ref={accountMenuRef}
              aria-label="account menu"
              aria-controls={menuOpen ? 'account-dropdown-menu' : undefined}
              aria-haspopup="true"
              aria-expanded={menuOpen ? 'true' : undefined}
              onClick={handleMenuOpen}
              size="small"
            >
              <Avatar sx={{ bgcolor: '#1e40af', width: 36, height: 36, fontSize: '0.9rem' }}>
                {user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
              </Avatar>
            </IconButton>
          </Stack>

          {/* User dropdown menu */}
          <Menu
            id="account-dropdown-menu"
            anchorEl={accountMenuRef.current}
            open={menuOpen}
            onClose={handleMenuClose}
            disableScrollLock
            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            PaperProps={{
              sx: {
                mt: 1,
                minWidth: 195,
                borderRadius: 2,
                boxShadow: '0 8px 24px rgba(15, 23, 42, 0.25)',
                border: '1px solid var(--rbg-border)',
              },
            }}
          >
            <MenuItem onClick={() => { handleMenuClose(); navigate('/profile'); }}>
              <ListItemIcon><AccountCircleIcon fontSize="small" /></ListItemIcon>
              My Profile
            </MenuItem>
            <MenuItem onClick={() => { toggleTheme(); handleMenuClose(); }}>
              <ListItemIcon>{isDark ? <LightModeIcon fontSize="small" sx={{ color: '#fbbf24' }} /> : <DarkModeIcon fontSize="small" />}</ListItemIcon>
              {isDark ? 'Light Mode' : 'Dark Mode'}
            </MenuItem>
            <Divider />
            <MenuItem onClick={handleLogout} sx={{ color: 'error.main' }}>
              <ListItemIcon><LogoutIcon fontSize="small" color="error" /></ListItemIcon>
              Logout
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      {/* Navigation Drawers */}
      <Box
        component="nav"
        sx={{
          width: { md: DRAWER_WIDTH },
          flexShrink: { md: 0 },
          '@media print': {
            display: 'none !important',
          },
        }}
      >
        {/* Mobile Drawer */}
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH },
          }}
        >
          {drawerContent}
        </Drawer>

        {/* Permanent Desktop Drawer */}
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH, borderRight: '1px solid var(--rbg-border)' },
          }}
          open
        >
          {drawerContent}
        </Drawer>
      </Box>

      {/* Main Content Viewport */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          p: { xs: 2, sm: 3 },
          width: { xs: '100%', md: `calc(100% - ${DRAWER_WIDTH}px)` },
          mt: '64px',
          '@media print': {
            p: 0,
            m: '0 !important',
            width: '100% !important',
          },
        }}
      >
        <React.Suspense
          fallback={
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
              <CircularProgress size={36} sx={{ color: 'var(--rbg-text-accent)' }} />
            </Box>
          }
        >
          <Outlet />
        </React.Suspense>
      </Box>

      {/* Mandatory Password Change Dialog for Newly Provisioned / Reset Accounts */}
      <Dialog
        open={Boolean(user?.mustChangePassword)}
        disableEscapeKeyDown
        maxWidth="xs"
        fullWidth
      >
        <form onSubmit={handleForcedPasswordChange}>
          <DialogTitle sx={{ fontWeight: 700 }}>Change Your Temporary Password</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2}>
              <Alert severity="info">
                Welcome to RBG Technologies! For security, please set a new personal password before accessing the portal.
              </Alert>
              {pwError && <Alert severity="error">{pwError}</Alert>}
              <TextField
                type="password"
                label="Temporary Password"
                fullWidth
                required
                value={pwCurrent}
                onChange={(e) => setPwCurrent(e.target.value)}
              />
              <TextField
                type="password"
                label="New Password (min 8 chars)"
                fullWidth
                required
                value={pwNew}
                onChange={(e) => setPwNew(e.target.value)}
              />
              <TextField
                type="password"
                label="Confirm New Password"
                fullWidth
                required
                value={pwConfirm}
                onChange={(e) => setPwConfirm(e.target.value)}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2, justifyContent: 'space-between' }}>
            <Button onClick={handleLogout} color="inherit" disabled={pwSubmitting}>
              Sign Out
            </Button>
            <Button type="submit" variant="contained" disabled={pwSubmitting} sx={{ bgcolor: '#1e40af' }}>
              {pwSubmitting ? 'Updating...' : 'Save New Password'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};
