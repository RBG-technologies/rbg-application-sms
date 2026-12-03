import React, { useState } from 'react';
import {
  AppBar,
  Box,
  CssBaseline,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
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
import AssignmentIcon from '@mui/icons-material/Assignment';
import CodeIcon from '@mui/icons-material/Code';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import PaymentsIcon from '@mui/icons-material/Payments';
import BusinessIcon from '@mui/icons-material/Business';
import WorkOutlineIcon from '@mui/icons-material/WorkOutline';
import AssessmentIcon from '@mui/icons-material/Assessment';
import DescriptionIcon from '@mui/icons-material/Description';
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
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { GlobalStudentSearch } from '../components/common/GlobalStudentSearch';
import { NotificationBell } from '../components/notifications/NotificationBell';

const DRAWER_WIDTH = 250;

interface NavItem {
  text: string;
  icon: React.ReactElement;
  path: string;
  permission?: string;
}

export const MainLayout: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const { user, logout, hasPermission } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = async () => {
    handleMenuClose();
    await logout();
    navigate('/login');
  };

  const navItems: NavItem[] = [
    { text: 'Dashboard', icon: <DashboardIcon />, path: '/dashboard', permission: 'DASHBOARD_VIEW' },
    { text: 'Students', icon: <PeopleIcon />, path: '/students', permission: 'STUDENT_VIEW' },
    { text: 'Follow-ups', icon: <EventNoteIcon />, path: '/follow-ups', permission: 'FOLLOW_UP_VIEW' },
    { text: 'Courses', icon: <SchoolIcon />, path: '/courses', permission: 'COURSE_VIEW' },
    { text: 'Batches', icon: <ClassIcon />, path: '/batches', permission: 'BATCH_VIEW' },
    { text: 'Attendance', icon: <EventAvailableIcon />, path: '/attendance', permission: 'ATTENDANCE_VIEW' },
    { text: 'Question Bank', icon: <QuizIcon />, path: '/question-bank', permission: 'QUESTION_VIEW' },
    { text: 'Exams', icon: <AssessmentIcon />, path: '/exams', permission: 'EXAM_VIEW' },
    { text: 'My Exams', icon: <PlayCircleOutlineIcon />, path: '/my-exams', permission: 'STUDENT_EXAM_TAKE' },
    { text: 'My Results', icon: <EmojiEventsIcon />, path: '/my-results', permission: 'STUDENT_EXAM_TAKE' },
    { text: 'Coding Tests', icon: <CodeIcon />, path: '/coding', permission: 'CODING_VIEW' },
    { text: 'Assignments', icon: <AssignmentIcon />, path: '/assignments', permission: 'ASSIGNMENT_VIEW' },
    { text: 'Fees', icon: <PaymentsIcon />, path: '/fees', permission: 'FEE_VIEW' },
    { text: 'Payments', icon: <ReceiptLongIcon />, path: '/payments', permission: 'PAYMENT_VIEW' },
    { text: 'My Fees', icon: <AccountBalanceWalletIcon />, path: '/my-fees', permission: 'STUDENT_FEE_VIEW' },
    { text: 'Companies', icon: <BusinessIcon />, path: '/companies', permission: 'COMPANY_VIEW' },
    { text: 'Interviews', icon: <MenuBookIcon />, path: '/interviews', permission: 'INTERVIEW_VIEW' },
    { text: 'Placement', icon: <WorkOutlineIcon />, path: '/placement', permission: 'PLACEMENT_VIEW' },
    { text: 'Documents', icon: <DescriptionIcon />, path: '/documents', permission: 'DOCUMENT_VIEW' },
    { text: 'Eligibility', icon: <FactCheckIcon />, path: '/eligibility', permission: 'ELIGIBILITY_VIEW' },
    { text: 'Reports', icon: <AssessmentIcon />, path: '/reports', permission: 'REPORT_VIEW' },
    { text: 'Notifications', icon: <NotificationsIcon />, path: '/notifications', permission: 'NOTIFICATION_VIEW' },
    { text: 'Announcements', icon: <CampaignIcon />, path: '/announcements', permission: 'ANNOUNCEMENT_VIEW' },
    { text: 'Fee Reminders', icon: <ReceiptLongIcon />, path: '/fee-reminders', permission: 'FEE_VIEW' },
    { text: 'Attendance Alerts', icon: <WarningAmberIcon />, path: '/low-attendance', permission: 'ATTENDANCE_VIEW' },
    { text: 'Users', icon: <ManageAccountsIcon />, path: '/users', permission: 'USER_VIEW' },
    { text: 'Settings', icon: <SettingsIcon />, path: '/settings', permission: 'SYSTEM_SETTINGS' },
    { text: 'Audit Logs', icon: <HistoryIcon />, path: '/audit-logs', permission: 'AUDIT_LOG_VIEW' },
  ];

  const visibleNavItems = navItems.filter((item) => {
    if (!item.permission) return true;
    return hasPermission(item.permission);
  });

  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Drawer Header */}
      <Toolbar sx={{ px: 2, bgcolor: '#0f172a', color: '#ffffff', minHeight: 64 }}>
        <Box
          component="img"
          src="/rbg-emblem.png"
          alt="RBG Technologies Logo"
          sx={{
            width: 44,
            height: 44,
            borderRadius: '50%',
            objectFit: 'cover',
            mr: 1.5,
            border: '2px solid rgba(56, 189, 248, 0.45)',
            boxShadow: '0 0 14px rgba(56, 189, 248, 0.3)',
            flexShrink: 0,
          }}
        />
        <Box>
          <Typography variant="subtitle1" fontWeight={700} lineHeight={1.2}>
            RBG Technologies
          </Typography>
          <Typography variant="caption" sx={{ color: '#94a3b8' }}>
            Student Management
          </Typography>
        </Box>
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
      <Box sx={{ p: 2, bgcolor: '#f8fafc' }}>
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
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#f8fafc' }}>
      <CssBaseline />

      {/* Top Navbar */}
      <AppBar
        position="fixed"
        sx={{
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          ml: { md: `${DRAWER_WIDTH}px` },
          bgcolor: '#ffffff',
          color: '#1e293b',
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.05)',
          borderBottom: '1px solid #e2e8f0',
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

          <Typography variant="h6" noWrap component="div" fontWeight={600} sx={{ display: { xs: 'none', sm: 'block' } }}>
            {navItems.find((n) => n.path === location.pathname)?.text || 'RBG Technologies'}
          </Typography>

          {/* Quick Global Student Search */}
          {hasPermission('STUDENT_VIEW') && (
            <Box sx={{ mx: 2, display: { xs: 'none', sm: 'block' } }}>
              <GlobalStudentSearch />
            </Box>
          )}

          <Stack direction="row" spacing={1.5} alignItems="center">
            <NotificationBell />
            {user?.roles?.[0] && (
              <Chip
                label={user.roles[0]}
                size="small"
                sx={{ bgcolor: '#eff6ff', color: '#1d4ed8', fontWeight: 600 }}
              />
            )}
            <IconButton aria-label="account menu" onClick={handleMenuOpen} size="small">
              <Avatar sx={{ bgcolor: '#1e40af', width: 36, height: 36, fontSize: '0.9rem' }}>
                {user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
              </Avatar>
            </IconButton>
          </Stack>

          {/* User dropdown menu */}
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          >
            <MenuItem onClick={() => { handleMenuClose(); navigate('/profile'); }}>
              <ListItemIcon><AccountCircleIcon fontSize="small" /></ListItemIcon>
              My Profile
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
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH, borderRight: '1px solid #e2e8f0' },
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
          p: 3,
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          mt: '64px',
          '@media print': {
            p: 0,
            m: '0 !important',
            width: '100% !important',
          },
        }}
      >
        <Outlet />
      </Box>
    </Box>
  );
};
