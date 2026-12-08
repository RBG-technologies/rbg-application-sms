import React, { useState } from 'react';
import {
  AppBar,
  Avatar,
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
  Menu,
  MenuItem,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  Award,
  BarChart3,
  BookOpen,
  CalendarCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileCheck2,
  History,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu as MenuIcon,
  Settings,
  UserCircle,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { GlobalStudentSearch } from '../components/common/GlobalStudentSearch';
import { NotificationBell } from '../components/notifications/NotificationBell';

const EXPANDED_WIDTH = 260;
const COLLAPSED_WIDTH = 82;

interface NavItem {
  text: string;
  icon: React.ReactElement;
  path: string;
  visible: boolean;
  matchPaths?: string[];
}

export const MainLayout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { user, logout, hasPermission } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const drawerWidth = collapsed && !isMobile ? COLLAPSED_WIDTH : EXPANDED_WIDTH;

  const isStaff =
    hasPermission('DASHBOARD_VIEW') ||
    hasPermission('STUDENT_VIEW') ||
    hasPermission('EXAM_VIEW');

  const navItems: NavItem[] = [
    {
      text: 'Dashboard',
      icon: <LayoutDashboard size={18} strokeWidth={1.9} />,
      path: '/dashboard',
      visible: hasPermission('DASHBOARD_VIEW'),
    },
    {
      text: 'Students',
      icon: <Users size={18} strokeWidth={1.9} />,
      path: '/students',
      visible: hasPermission('STUDENT_VIEW'),
      matchPaths: ['/students', '/follow-ups'],
    },
    {
      text: 'Batches',
      icon: <Layers size={18} strokeWidth={1.9} />,
      path: '/batches',
      visible: hasPermission('BATCH_VIEW'),
    },
    {
      text: 'Courses',
      icon: <BookOpen size={18} strokeWidth={1.9} />,
      path: '/courses',
      visible: hasPermission('COURSE_VIEW'),
    },
    {
      text: 'Attendance',
      icon: <CalendarCheck size={18} strokeWidth={1.9} />,
      path: '/attendance',
      visible: hasPermission('ATTENDANCE_VIEW'),
      matchPaths: ['/attendance', '/low-attendance'],
    },
    {
      text: 'Examinations',
      icon: <ClipboardList size={18} strokeWidth={1.9} />,
      path: hasPermission('EXAM_VIEW') ? '/exams' : '/my-exams',
      visible: hasPermission('EXAM_VIEW') || hasPermission('STUDENT_EXAM_TAKE') || !isStaff,
      matchPaths: ['/exams', '/question-bank', '/my-exams'],
    },
    {
      text: 'Results',
      icon: <Award size={18} strokeWidth={1.9} />,
      path: hasPermission('RESULT_VIEW') ? '/results' : '/my-results',
      visible: hasPermission('RESULT_VIEW') || hasPermission('STUDENT_EXAM_TAKE') || !isStaff,
      matchPaths: ['/results', '/my-results'],
    },
    {
      text: 'Fees',
      icon: <Wallet size={18} strokeWidth={1.9} />,
      path: hasPermission('FEE_VIEW') ? '/fees' : '/my-fees',
      visible: hasPermission('FEE_VIEW') || hasPermission('STUDENT_FEE_VIEW'),
      matchPaths: ['/fees', '/payments', '/fee-reminders', '/my-fees'],
    },
    {
      text: 'Reports',
      icon: <BarChart3 size={18} strokeWidth={1.9} />,
      path: '/reports',
      visible: hasPermission('REPORT_VIEW'),
    },
    {
      text: 'Settings',
      icon: <Settings size={18} strokeWidth={1.9} />,
      path: '/settings',
      visible: hasPermission('SYSTEM_SETTINGS'),
    },
  ];

  const visibleNavItems = navItems.filter((item) => item.visible);

  const isNavSelected = (item: NavItem): boolean => {
    if (item.path === '/results' && location.pathname.includes('/results')) {
      return true;
    }
    if (item.path === '/exams' && location.pathname.includes('/results')) {
      return false;
    }
    if (item.matchPaths) {
      return item.matchPaths.some(
        (prefix) => location.pathname === prefix || location.pathname.startsWith(`${prefix}/`)
      );
    }
    return location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
  };

  const handleDrawerToggle = () => setMobileOpen((prev) => !prev);
  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => setAnchorEl(event.currentTarget);
  const handleMenuClose = () => setAnchorEl(null);

  const handleLogout = async () => {
    handleMenuClose();
    await logout();
    navigate('/login');
  };

  const activeNavLabel =
    visibleNavItems.find((item) => isNavSelected(item))?.text ||
    (location.pathname === '/eligibility'
      ? 'Interview Eligibility'
      : location.pathname === '/users'
      ? 'Users'
      : location.pathname === '/audit-logs'
      ? 'Audit Logs'
      : location.pathname === '/announcements'
      ? 'Announcements'
      : location.pathname === '/notifications'
      ? 'Notifications'
      : location.pathname === '/profile'
      ? 'Profile'
      : 'RBG Technologies');

  const userInitial = (user?.fullName || user?.username || 'U').charAt(0).toUpperCase();

  const drawerContent = (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: '#36534F',
        color: '#FFFFFF',
        overflowX: 'hidden',
      }}
    >
      {/* Institute Logo + Collapse Control */}
      <Box
        sx={{
          px: collapsed && !isMobile ? 1.5 : 2.25,
          py: 2.25,
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed && !isMobile ? 'center' : 'space-between',
          gap: 1,
        }}
      >
        <Stack
          direction="row"
          spacing={1.5}
          alignItems="center"
          onClick={() => navigate('/dashboard')}
          sx={{ cursor: 'pointer', minWidth: 0 }}
        >
          <Box
            component="img"
            src="/rbg-emblem.png"
            alt="RBG Technologies"
            sx={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              objectFit: 'cover',
              border: '2px solid rgba(209, 165, 47, 0.7)',
              flexShrink: 0,
            }}
          />
          {(!collapsed || isMobile) && (
            <Box sx={{ minWidth: 0 }}>
              <Typography
                variant="subtitle2"
                fontWeight={700}
                noWrap
                sx={{ color: '#FFFFFF', letterSpacing: '-0.01em', lineHeight: 1.25 }}
              >
                RBG Technologies
              </Typography>
              <Typography
                variant="caption"
                noWrap
                sx={{ color: 'rgba(232, 240, 240, 0.72)', display: 'block', fontSize: '0.7rem' }}
              >
                Student Management
              </Typography>
            </Box>
          )}
        </Stack>

        {!isMobile && (
          <IconButton
            size="small"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            sx={{
              color: 'rgba(255,255,255,0.8)',
              bgcolor: 'rgba(255,255,255,0.08)',
              borderRadius: '10px',
              width: 28,
              height: 28,
              '&:hover': { bgcolor: 'rgba(255,255,255,0.16)', color: '#FFFFFF' },
            }}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </IconButton>
        )}
      </Box>

      {/* User Profile Block in Sidebar */}
      <Box
        sx={{
          mx: collapsed && !isMobile ? 1.5 : 2,
          mb: 2,
          p: collapsed && !isMobile ? 1 : 1.5,
          borderRadius: '14px',
          bgcolor: 'rgba(255, 255, 255, 0.08)',
          border: '1px solid rgba(255, 255, 255, 0.09)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed && !isMobile ? 'center' : 'flex-start',
          gap: 1.5,
        }}
      >
        <Avatar
          sx={{
            width: 38,
            height: 38,
            bgcolor: '#D1A52F',
            color: '#1F312E',
            fontWeight: 700,
            fontSize: '0.95rem',
            flexShrink: 0,
          }}
        >
          {userInitial}
        </Avatar>
        {(!collapsed || isMobile) && (
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="body2"
              fontWeight={600}
              noWrap
              sx={{ color: '#FFFFFF', lineHeight: 1.3 }}
            >
              {user?.fullName || user?.username}
            </Typography>
            <Typography
              variant="caption"
              noWrap
              sx={{
                color: 'rgba(232, 240, 240, 0.72)',
                display: 'block',
                fontSize: '0.72rem',
              }}
            >
              {user?.email || user?.username}
            </Typography>
          </Box>
        )}
      </Box>

      {/* Clean Compact Navigation */}
      <List
        sx={{
          px: collapsed && !isMobile ? 1.25 : 2,
          py: 0.5,
          flexGrow: 1,
          overflowY: 'auto',
          '&::-webkit-scrollbar': { width: 4 },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: 'rgba(255,255,255,0.18)',
            borderRadius: 4,
          },
        }}
      >
        {visibleNavItems.map((item) => {
          const selected = isNavSelected(item);
          const button = (
            <ListItemButton
              onClick={() => {
                navigate(item.path);
                if (isMobile) setMobileOpen(false);
              }}
              selected={selected}
              sx={{
                borderRadius: '14px',
                mb: 0.6,
                px: collapsed && !isMobile ? 1.25 : 1.75,
                py: 1.05,
                justifyContent: collapsed && !isMobile ? 'center' : 'flex-start',
                color: selected ? '#36534F' : 'rgba(255, 255, 255, 0.82)',
                bgcolor: selected ? '#FFFFFF' : 'transparent',
                transition: 'all 0.2s ease',
                '&:hover': {
                  bgcolor: selected ? '#FFFFFF' : 'rgba(255, 255, 255, 0.1)',
                  color: selected ? '#36534F' : '#FFFFFF',
                },
                '&.Mui-selected': {
                  bgcolor: '#FFFFFF',
                  color: '#36534F',
                  boxShadow: '0 4px 14px rgba(17, 31, 29, 0.16)',
                  '&:hover': {
                    bgcolor: '#FFFFFF',
                  },
                },
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: collapsed && !isMobile ? 0 : 34,
                  color: selected ? '#36534F' : 'rgba(255, 255, 255, 0.82)',
                  justifyContent: 'center',
                }}
              >
                {item.icon}
              </ListItemIcon>
              {(!collapsed || isMobile) && (
                <ListItemText
                  primary={item.text}
                  primaryTypographyProps={{
                    fontSize: '0.86rem',
                    fontWeight: selected ? 700 : 500,
                    noWrap: true,
                  }}
                />
              )}
            </ListItemButton>
          );

          return (
            <ListItem key={item.text} disablePadding sx={{ display: 'block' }}>
              {collapsed && !isMobile ? (
                <Tooltip title={item.text} placement="right">
                  {button}
                </Tooltip>
              ) : (
                button
              )}
            </ListItem>
          );
        })}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#E8F0F0' }}>
      <CssBaseline />

      {/* Minimal Top Bar */}
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          width: { md: `calc(100% - ${drawerWidth}px)` },
          ml: { md: `${drawerWidth}px` },
          bgcolor: '#FFFFFF',
          color: '#344A47',
          borderRadius: 0,
          border: 'none',
          borderBottom: '1px solid #E5EBEA',
          boxShadow: 'none',
          transition: 'width 0.2s ease, margin-left 0.2s ease',
          '@media print': {
            display: 'none !important',
          },
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between', minHeight: 64, px: { xs: 2, sm: 3 } }}>
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
            <IconButton
              color="inherit"
              edge="start"
              onClick={handleDrawerToggle}
              aria-label="Open navigation menu"
              sx={{ display: { md: 'none' }, color: '#344A47' }}
            >
              <MenuIcon size={20} />
            </IconButton>

            <Typography
              variant="subtitle1"
              noWrap
              fontWeight={700}
              sx={{ color: '#344A47', fontSize: '1rem' }}
            >
              {activeNavLabel}
            </Typography>
          </Stack>

          <Stack direction="row" spacing={1.25} alignItems="center">
            {hasPermission('STUDENT_VIEW') && (
              <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
                <GlobalStudentSearch />
              </Box>
            )}

            <NotificationBell />

            <IconButton
              aria-label="account menu"
              onClick={handleMenuOpen}
              size="small"
              sx={{
                borderRadius: '12px',
                px: 1,
                py: 0.5,
                border: '1px solid #E5EBEA',
                bgcolor: '#FFFFFF',
                gap: 0.75,
                '&:hover': { bgcolor: '#F5F9F8' },
              }}
            >
              <Avatar
                sx={{
                  bgcolor: '#36534F',
                  color: '#FFFFFF',
                  width: 30,
                  height: 30,
                  fontSize: '0.82rem',
                  fontWeight: 700,
                }}
              >
                {userInitial}
              </Avatar>
              <Typography
                variant="caption"
                fontWeight={600}
                sx={{ color: '#344A47', display: { xs: 'none', sm: 'block' } }}
              >
                {user?.fullName?.split(' ')[0] || user?.username}
              </Typography>
              <ChevronDown size={14} color="#84918F" />
            </IconButton>
          </Stack>

          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            PaperProps={{
              sx: { mt: 1, minWidth: 210, borderRadius: '14px', border: '1px solid #E5EBEA' },
            }}
          >
            <Box sx={{ px: 2, py: 1.25 }}>
              <Typography variant="body2" fontWeight={700} color="#344A47" noWrap>
                {user?.fullName || user?.username}
              </Typography>
              <Typography variant="caption" color="#84918F" noWrap sx={{ display: 'block' }}>
                {user?.email || user?.roles?.[0] || ''}
              </Typography>
            </Box>
            <Divider />
            <MenuItem
              onClick={() => {
                handleMenuClose();
                navigate('/profile');
              }}
            >
              <ListItemIcon>
                <UserCircle size={16} color="#344A47" />
              </ListItemIcon>
              My Profile
            </MenuItem>
            {hasPermission('ELIGIBILITY_VIEW') && (
              <MenuItem
                onClick={() => {
                  handleMenuClose();
                  navigate('/eligibility');
                }}
              >
                <ListItemIcon>
                  <FileCheck2 size={16} color="#344A47" />
                </ListItemIcon>
                Interview Eligibility
              </MenuItem>
            )}
            {hasPermission('ANNOUNCEMENT_VIEW') && (
              <MenuItem
                onClick={() => {
                  handleMenuClose();
                  navigate('/announcements');
                }}
              >
                <ListItemIcon>
                  <Megaphone size={16} color="#344A47" />
                </ListItemIcon>
                Announcements
              </MenuItem>
            )}
            {hasPermission('USER_VIEW') && (
              <MenuItem
                onClick={() => {
                  handleMenuClose();
                  navigate('/users');
                }}
              >
                <ListItemIcon>
                  <UserCog size={16} color="#344A47" />
                </ListItemIcon>
                Staff Users
              </MenuItem>
            )}
            {hasPermission('AUDIT_LOG_VIEW') && (
              <MenuItem
                onClick={() => {
                  handleMenuClose();
                  navigate('/audit-logs');
                }}
              >
                <ListItemIcon>
                  <History size={16} color="#344A47" />
                </ListItemIcon>
                Audit Logs
              </MenuItem>
            )}
            <Divider />
            <MenuItem onClick={handleLogout} sx={{ color: '#C94A4A' }}>
              <ListItemIcon>
                <LogOut size={16} color="#C94A4A" />
              </ListItemIcon>
              Logout
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      {/* Navigation Drawers */}
      <Box
        component="nav"
        sx={{
          width: { md: drawerWidth },
          flexShrink: { md: 0 },
          transition: 'width 0.2s ease',
          '@media print': {
            display: 'none !important',
          },
        }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: EXPANDED_WIDTH,
              borderRadius: 0,
              border: 'none',
              bgcolor: '#36534F',
            },
          }}
        >
          {drawerContent}
        </Drawer>

        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
              borderRadius: 0,
              border: 'none',
              bgcolor: '#36534F',
              transition: 'width 0.2s ease',
            },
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
          p: { xs: 2, sm: 3, md: 3.5 },
          width: { md: `calc(100% - ${drawerWidth}px)` },
          mt: '64px',
          minWidth: 0,
          transition: 'width 0.2s ease',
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
