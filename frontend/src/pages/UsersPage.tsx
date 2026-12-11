import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  TextField,
  Button,
  IconButton,
  Chip,
  Switch,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
  Alert,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  ListItemText,
  OutlinedInput,
  Tooltip,
} from '@mui/material';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import EditIcon from '@mui/icons-material/Edit';
import KeyIcon from '@mui/icons-material/Key';
import SearchIcon from '@mui/icons-material/Search';
import { userApi, CreateUserData, UpdateUserData } from '../api/userApi';
import { roleApi } from '../api/roleApi';
import { User, Role } from '../types/auth';
import { useAuth } from '../context/AuthContext';

export const UsersPage: React.FC = () => {
  const { hasPermission } = useAuth();

  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Dialogs state
  const [createOpen, setCreateOpen] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [resetUser, setResetUser] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('');

  // Create Form State
  const [createData, setCreateData] = useState<CreateUserData>({
    username: '',
    password: '',
    fullName: '',
    email: '',
    phone: '',
    roleIds: [],
  });

  // Edit Form State
  const [editData, setEditData] = useState<UpdateUserData>({
    fullName: '',
    email: '',
    phone: '',
    roleIds: [],
    active: true,
  });

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await userApi.getUsers(searchTerm, page, rowsPerPage);
      if (res.success && res.data) {
        setUsers(res.data.content);
        setTotalUsers(res.data.totalElements);
      }
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.response?.data?.message || 'Failed to load users' });
    } finally {
      setLoading(false);
    }
  };

  const loadRoles = async () => {
    try {
      const res = await roleApi.getRoles();
      if (res.success && res.data) {
        setRoles(res.data);
      }
    } catch {
      // If user lacks role view permission, ignore
    }
  };

  useEffect(() => {
    loadUsers();
  }, [page, rowsPerPage]);

  useEffect(() => {
    loadRoles();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    loadUsers();
  };

  const handleStatusToggle = async (user: User) => {
    try {
      await userApi.updateUserStatus(user.id, !user.active);
      setAlertMsg({ type: 'success', text: `User ${user.username} status updated.` });
      loadUsers();
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.response?.data?.message || 'Failed to update user status.' });
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (createData.roleIds.length === 0) {
      setAlertMsg({ type: 'error', text: 'Please assign at least one role.' });
      return;
    }
    try {
      await userApi.createUser(createData);
      setAlertMsg({ type: 'success', text: `User ${createData.username} created successfully.` });
      setCreateOpen(false);
      setCreateData({ username: '', password: '', fullName: '', email: '', phone: '', roleIds: [] });
      loadUsers();
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.response?.data?.message || 'Failed to create user.' });
    }
  };

  const handleEditOpen = (u: User) => {
    setEditUser(u);
    const assignedRoleIds = roles
      .filter((r) => u.roles?.includes(r.roleName))
      .map((r) => r.id);

    setEditData({
      fullName: u.fullName,
      email: u.email,
      phone: u.phone || '',
      roleIds: assignedRoleIds,
      active: u.active,
    });
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    try {
      await userApi.updateUser(editUser.id, editData);
      setAlertMsg({ type: 'success', text: `User ${editUser.username} updated successfully.` });
      setEditUser(null);
      loadUsers();
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.response?.data?.message || 'Failed to update user.' });
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetUser || newPassword.length < 8) {
      setAlertMsg({ type: 'error', text: 'Password must be at least 8 characters long.' });
      return;
    }
    try {
      await userApi.resetPassword(resetUser.id, newPassword);
      setAlertMsg({ type: 'success', text: `Password for ${resetUser.username} reset successfully.` });
      setResetUser(null);
      setNewPassword('');
    } catch (err: any) {
      setAlertMsg({ type: 'error', text: err.response?.data?.message || 'Failed to reset password.' });
    }
  };

  return (
    <Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h5" fontWeight={700} color="var(--rbg-text-primary)">
            Staff Users & Permissions
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage institute employees, credentials, and role assignments.
          </Typography>
        </Box>

        {hasPermission('USER_CREATE') && (
          <Button
            variant="contained"
            startIcon={<PersonAddIcon />}
            onClick={() => setCreateOpen(true)}
            sx={{ bgcolor: '#1e40af', '&:hover': { bgcolor: '#1e3a8a' }, borderRadius: 2 }}
          >
            Add New User
          </Button>
        )}
      </Stack>

      {alertMsg && (
        <Alert severity={alertMsg.type} onClose={() => setAlertMsg(null)} sx={{ mb: 3, borderRadius: 2 }}>
          {alertMsg.text}
        </Alert>
      )}

      {/* Search Bar */}
      <Paper elevation={0} sx={{ p: 2, mb: 3, borderRadius: 2, border: '1px solid var(--rbg-border)', bgcolor: 'var(--rbg-bg-surface)' }}>
        <form onSubmit={handleSearch}>
          <Stack direction="row" spacing={2} alignItems="center">
            <TextField
              size="small"
              placeholder="Search by username, full name, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              fullWidth
              InputProps={{
                startAdornment: <SearchIcon sx={{ color: '#94a3b8', mr: 1 }} />,
              }}
            />
            <Button type="submit" variant="outlined" sx={{ px: 3 }}>
              Search
            </Button>
          </Stack>
        </form>
      </Paper>

      {/* Users Table */}
      <TableContainer component={Paper} elevation={1} sx={{ borderRadius: 2, overflow: 'hidden' }}>
        <Table>
          <TableHead sx={{ bgcolor: 'var(--rbg-bg-muted)' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 600 }}>Username</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Full Name</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Email</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Roles</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 600 }} align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                  <CircularProgress size={32} />
                </TableCell>
              </TableRow>
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                  No users found.
                </TableCell>
              </TableRow>
            ) : (
              users.map((u) => (
                <TableRow key={u.id} hover>
                  <TableCell sx={{ fontWeight: 600 }}>{u.username}</TableCell>
                  <TableCell>{u.fullName}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={0.5} flexWrap="wrap" gap={0.5}>
                      {u.roles?.map((r) => (
                        <Chip key={r} label={r} size="small" color="primary" variant="outlined" sx={{ fontWeight: 600 }} />
                      ))}
                    </Stack>
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={u.active}
                      onChange={() => handleStatusToggle(u)}
                      disabled={!hasPermission('USER_UPDATE')}
                      color="success"
                      size="small"
                    />
                    <Typography variant="caption" sx={{ ml: 0.5, color: u.active ? 'success.main' : 'text.disabled' }}>
                      {u.active ? 'Active' : 'Inactive'}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={1} justifyContent="flex-end">
                      {hasPermission('USER_UPDATE') && (
                        <>
                          <Tooltip title="Edit User">
                            <IconButton size="small" onClick={() => handleEditOpen(u)}>
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Reset Password">
                            <IconButton size="small" onClick={() => setResetUser(u)}>
                              <KeyIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <TablePagination
          component="div"
          count={totalUsers}
          page={page}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 20, 50]}
        />
      </TableContainer>

      {/* Create User Dialog */}
      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleCreateSubmit}>
          <DialogTitle fontWeight={700}>Create New Staff User</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField
                label="Username"
                required
                fullWidth
                value={createData.username}
                onChange={(e) => setCreateData({ ...createData, username: e.target.value })}
              />
              <TextField
                label="Full Name"
                required
                fullWidth
                value={createData.fullName}
                onChange={(e) => setCreateData({ ...createData, fullName: e.target.value })}
              />
              <TextField
                label="Email Address"
                type="email"
                required
                fullWidth
                value={createData.email}
                onChange={(e) => setCreateData({ ...createData, email: e.target.value })}
              />
              <TextField
                label="Phone Number"
                fullWidth
                value={createData.phone}
                onChange={(e) => setCreateData({ ...createData, phone: e.target.value })}
              />
              <TextField
                label="Initial Password (min 8 chars)"
                type="password"
                required
                fullWidth
                value={createData.password}
                onChange={(e) => setCreateData({ ...createData, password: e.target.value })}
              />
              <FormControl fullWidth required>
                <InputLabel id="create-roles-label">Roles</InputLabel>
                <Select
                  labelId="create-roles-label"
                  multiple
                  value={createData.roleIds}
                  onChange={(e) => setCreateData({ ...createData, roleIds: e.target.value as number[] })}
                  input={<OutlinedInput label="Roles" />}
                  renderValue={(selected) => (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {selected.map((roleId) => {
                        const role = roles.find((r) => r.id === roleId);
                        return <Chip key={roleId} label={role?.roleName || roleId} size="small" />;
                      })}
                    </Box>
                  )}
                >
                  {roles.map((role) => (
                    <MenuItem key={role.id} value={role.id}>
                      <Checkbox checked={createData.roleIds.indexOf(role.id) > -1} />
                      <ListItemText primary={role.roleName} secondary={role.description} />
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" sx={{ bgcolor: '#1e40af' }}>
              Create User
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={Boolean(editUser)} onClose={() => setEditUser(null)} maxWidth="sm" fullWidth>
        <form onSubmit={handleEditSubmit}>
          <DialogTitle fontWeight={700}>Edit User: {editUser?.username}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField
                label="Full Name"
                required
                fullWidth
                value={editData.fullName}
                onChange={(e) => setEditData({ ...editData, fullName: e.target.value })}
              />
              <TextField
                label="Email Address"
                type="email"
                required
                fullWidth
                value={editData.email}
                onChange={(e) => setEditData({ ...editData, email: e.target.value })}
              />
              <TextField
                label="Phone Number"
                fullWidth
                value={editData.phone}
                onChange={(e) => setEditData({ ...editData, phone: e.target.value })}
              />
              <FormControl fullWidth required>
                <InputLabel id="edit-roles-label">Roles</InputLabel>
                <Select
                  labelId="edit-roles-label"
                  multiple
                  value={editData.roleIds}
                  onChange={(e) => setEditData({ ...editData, roleIds: e.target.value as number[] })}
                  input={<OutlinedInput label="Roles" />}
                  renderValue={(selected) => (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {selected.map((roleId) => {
                        const role = roles.find((r) => r.id === roleId);
                        return <Chip key={roleId} label={role?.roleName || roleId} size="small" />;
                      })}
                    </Box>
                  )}
                >
                  {roles.map((role) => (
                    <MenuItem key={role.id} value={role.id}>
                      <Checkbox checked={editData.roleIds.indexOf(role.id) > -1} />
                      <ListItemText primary={role.roleName} />
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={() => setEditUser(null)}>Cancel</Button>
            <Button type="submit" variant="contained" sx={{ bgcolor: '#1e40af' }}>
              Save Changes
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={Boolean(resetUser)} onClose={() => setResetUser(null)} maxWidth="xs" fullWidth>
        <form onSubmit={handleResetPasswordSubmit}>
          <DialogTitle fontWeight={700}>Reset Password for {resetUser?.username}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField
                label="New Password (min 8 chars)"
                type="password"
                required
                fullWidth
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={() => setResetUser(null)}>Cancel</Button>
            <Button type="submit" variant="contained" color="warning">
              Reset Password
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};
