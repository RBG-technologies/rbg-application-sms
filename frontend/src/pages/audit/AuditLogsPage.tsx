import React, { useEffect, useState, useCallback } from 'react';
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
  Grid,
  MenuItem,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Alert,
  Stack,
  Tooltip,
  Divider,
  Card,
  CardContent,
} from '@mui/material';
import HistoryIcon from '@mui/icons-material/History';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import VisibilityIcon from '@mui/icons-material/Visibility';
import FilterListIcon from '@mui/icons-material/FilterList';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import CloseIcon from '@mui/icons-material/Close';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import { auditApi } from '../../api/auditApi';
import { AuditLog, AuditLogFilter } from '../../types/audit';

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [totalElements, setTotalElements] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState<string>('');
  const [selectedAction, setSelectedAction] = useState<string>('');
  const [selectedEntity, setSelectedEntity] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');

  // Pagination & Sorting
  const [page, setPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(25);
  const [sortBy, setSortBy] = useState<string>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Metadata dropdowns
  const [distinctActions, setDistinctActions] = useState<string[]>([]);
  const [distinctEntities, setDistinctEntities] = useState<string[]>([]);

  // Detail Modal
  const [selectedAudit, setSelectedAudit] = useState<AuditLog | null>(null);
  const [detailsOpen, setDetailsOpen] = useState<boolean>(false);

  useEffect(() => {
    loadMetadata();
  }, []);

  const loadMetadata = async () => {
    try {
      const [actions, entities] = await Promise.all([
        auditApi.getDistinctActions(),
        auditApi.getDistinctEntities(),
      ]);
      setDistinctActions(actions);
      setDistinctEntities(entities);
    } catch (e) {
      console.warn('Failed to load audit filter metadata', e);
    }
  };

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const filter: AuditLogFilter = {
        search: search.trim() || undefined,
        action: selectedAction || undefined,
        entityName: selectedEntity || undefined,
        status: selectedStatus || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        page,
        size: pageSize,
        sortBy,
        sortDir,
      };

      const res = await auditApi.getAuditLogs(filter);
      setLogs(res.content || []);
      setTotalElements(res.totalElements || 0);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Unable to load audit logs. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [search, selectedAction, selectedEntity, selectedStatus, fromDate, toDate, page, pageSize, sortBy, sortDir]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleApplyFilter = () => {
    setPage(0);
    fetchLogs();
  };

  const handleClearFilters = () => {
    setSearch('');
    setSelectedAction('');
    setSelectedEntity('');
    setSelectedStatus('');
    setFromDate('');
    setToDate('');
    setPage(0);
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
  };

  const openDetails = (logItem: AuditLog) => {
    setSelectedAudit(logItem);
    setDetailsOpen(true);
  };

  const formatJson = (val: string | null): string => {
    if (!val) return 'None';
    try {
      const parsed = JSON.parse(val);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return val;
    }
  };

  const formatTimestamp = (dateStr: string): string => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });
    } catch {
      return dateStr;
    }
  };

  const getActionColor = (action: string) => {
    if (action.includes('CREATED')) return 'success';
    if (action.includes('UPDATED')) return 'info';
    if (action.includes('VOID') || action.includes('DELETED') || action.includes('CANCEL')) return 'error';
    if (action.includes('LOGIN')) return 'primary';
    return 'default';
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1400, mx: 'auto' }}>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
          <HistoryIcon color="primary" sx={{ fontSize: 32 }} />
          <Typography variant="h4" fontWeight={700} color="var(--rbg-text-primary)">
            Audit Logs
          </Typography>
        </Stack>
        <Typography variant="body1" color="text.secondary">
          Immutable historical audit trail documenting who changed what, which records were modified, before/after values, and action results.
        </Typography>
      </Box>

      {errorMsg && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }} onClose={() => setErrorMsg(null)}>
          {errorMsg}
        </Alert>
      )}

      {/* Filter Toolbar */}
      <Paper elevation={0} sx={{ p: 2.5, mb: 3, border: '1px solid var(--rbg-border)', borderRadius: 3 }}>
        <Grid container spacing={2} alignItems="center">
          {/* Search */}
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search ID, Receipt, Action..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleApplyFilter()}
              InputProps={{
                startAdornment: <SearchIcon sx={{ color: '#94a3b8', mr: 1, fontSize: 20 }} />,
              }}
            />
          </Grid>

          {/* Action Filter */}
          <Grid item xs={12} sm={6} md={2}>
            <TextField
              select
              fullWidth
              size="small"
              label="Action"
              value={selectedAction}
              onChange={(e) => setSelectedAction(e.target.value)}
            >
              <MenuItem value="">All Actions</MenuItem>
              {distinctActions.map((act) => (
                <MenuItem key={act} value={act}>
                  {act}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          {/* Entity Filter */}
          <Grid item xs={12} sm={6} md={2}>
            <TextField
              select
              fullWidth
              size="small"
              label="Module / Entity"
              value={selectedEntity}
              onChange={(e) => setSelectedEntity(e.target.value)}
            >
              <MenuItem value="">All Entities</MenuItem>
              {distinctEntities.map((ent) => (
                <MenuItem key={ent} value={ent}>
                  {ent}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          {/* Status Filter */}
          <Grid item xs={12} sm={6} md={1.5}>
            <TextField
              select
              fullWidth
              size="small"
              label="Status"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              <MenuItem value="">All Statuses</MenuItem>
              <MenuItem value="SUCCESS">SUCCESS</MenuItem>
              <MenuItem value="FAILURE">FAILURE</MenuItem>
            </TextField>
          </Grid>

          {/* From Date */}
          <Grid item xs={6} sm={6} md={1.5}>
            <TextField
              fullWidth
              size="small"
              type="date"
              label="From Date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          {/* To Date */}
          <Grid item xs={6} sm={6} md={1.5}>
            <TextField
              fullWidth
              size="small"
              type="date"
              label="To Date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          {/* Buttons */}
          <Grid item xs={12} md={0.5} sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Apply Filters">
              <Button
                variant="contained"
                size="small"
                onClick={handleApplyFilter}
                sx={{ minWidth: 40, height: 40, bgcolor: '#1e40af', '&:hover': { bgcolor: '#1e3a8a' } }}
              >
                <FilterListIcon fontSize="small" />
              </Button>
            </Tooltip>
            <Tooltip title="Clear Filters">
              <Button
                variant="outlined"
                color="inherit"
                size="small"
                onClick={handleClearFilters}
                sx={{ minWidth: 40, height: 40 }}
              >
                <ClearIcon fontSize="small" />
              </Button>
            </Tooltip>
          </Grid>
        </Grid>
      </Paper>

      {/* Table Section */}
      <Paper elevation={0} sx={{ border: '1px solid var(--rbg-border)', borderRadius: 3, overflow: 'hidden' }}>
        <TableContainer sx={{ maxHeight: 650 }}>
          <Table stickyHeader sx={{ minWidth: 800 }}>
            <TableHead>
              <TableRow sx={{ '& th': { bgcolor: 'var(--rbg-bg-subtle)', fontWeight: 700, color: 'var(--rbg-text-muted)' } }}>
                <TableCell
                  onClick={() => handleSort('createdAt')}
                  sx={{ cursor: 'pointer', userSelect: 'none' }}
                >
                  <Stack direction="row" spacing={0.5} alignItems="center">
                    <span>Date / Time</span>
                    {sortBy === 'createdAt' &&
                      (sortDir === 'asc' ? <ArrowUpwardIcon fontSize="inherit" /> : <ArrowDownwardIcon fontSize="inherit" />)}
                  </Stack>
                </TableCell>
                <TableCell>User</TableCell>
                <TableCell
                  onClick={() => handleSort('action')}
                  sx={{ cursor: 'pointer', userSelect: 'none' }}
                >
                  <Stack direction="row" spacing={0.5} alignItems="center">
                    <span>Action</span>
                    {sortBy === 'action' &&
                      (sortDir === 'asc' ? <ArrowUpwardIcon fontSize="inherit" /> : <ArrowDownwardIcon fontSize="inherit" />)}
                  </Stack>
                </TableCell>
                <TableCell>Entity</TableCell>
                <TableCell>Record ID</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="center">Inspect</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={36} thickness={4} />
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                      Loading audit logs...
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <Typography variant="body1" fontWeight={600} color="text.secondary">
                      No audit records found.
                    </Typography>
                    <Typography variant="caption" color="text.disabled">
                      Try adjusting your search criteria or date filters.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((row) => (
                  <TableRow
                    key={row.id}
                    hover
                    sx={{ '&:last-child td, &:last-child th': { border: 0 } }}
                  >
                    <TableCell sx={{ fontSize: '0.85rem', color: 'var(--rbg-text-heading)' }}>
                      {formatTimestamp(row.createdAt)}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600} color="var(--rbg-text-primary)">
                        {row.username || 'System'}
                      </Typography>
                      {row.userFullName && (
                        <Typography variant="caption" color="text.secondary">
                          {row.userFullName}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={row.action}
                        size="small"
                        color={getActionColor(row.action) as any}
                        variant="outlined"
                        sx={{ fontWeight: 600, fontSize: '0.75rem' }}
                      />
                    </TableCell>
                    <TableCell sx={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--rbg-text-secondary)' }}>
                      {row.entityName}
                    </TableCell>
                    <TableCell sx={{ fontSize: '0.85rem', fontFamily: 'monospace', color: '#64748b' }}>
                      {row.entityId || '-'}
                    </TableCell>
                    <TableCell>
                      <Chip
                        icon={row.status === 'SUCCESS' ? <CheckCircleIcon /> : <ErrorIcon />}
                        label={row.status}
                        size="small"
                        color={row.status === 'SUCCESS' ? 'success' : 'error'}
                        sx={{ fontSize: '0.7rem', fontWeight: 700 }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title="View Detailed Audit Entry">
                        <IconButton
                          size="small"
                          onClick={() => openDetails(row)}
                          sx={{ color: 'var(--rbg-text-accent)', '&:hover': { bgcolor: 'var(--rbg-bg-soft-blue)' } }}
                        >
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Pagination */}
        <TablePagination
          rowsPerPageOptions={[25, 50, 100]}
          component="div"
          count={totalElements}
          rowsPerPage={pageSize}
          page={page}
          onPageChange={(_, newPage) => setPage(newPage)}
          onRowsPerPageChange={(e) => {
            setPageSize(parseInt(e.target.value, 10));
            setPage(0);
          }}
          sx={{ borderTop: '1px solid var(--rbg-border)', bgcolor: 'var(--rbg-bg-subtle)' }}
        />
      </Paper>

      {/* Details Dialog */}
      <Dialog
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ pb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <HistoryIcon color="primary" />
            <Typography variant="h6" fontWeight={700}>
              Audit Record Details
            </Typography>
          </Stack>
          <IconButton size="small" onClick={() => setDetailsOpen(false)}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ pt: 2.5 }}>
          {selectedAudit && (
            <Box>
              {/* Meta Grid */}
              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="caption" color="text.secondary">
                    Action
                  </Typography>
                  <Typography variant="body1" fontWeight={700} color="var(--rbg-text-primary)">
                    {selectedAudit.action}
                  </Typography>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Typography variant="caption" color="text.secondary">
                    Timestamp
                  </Typography>
                  <Typography variant="body1" fontWeight={600} color="var(--rbg-text-primary)">
                    {formatTimestamp(selectedAudit.createdAt)}
                  </Typography>
                </Grid>

                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="text.secondary">
                    User
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {selectedAudit.username} {selectedAudit.userFullName ? `(${selectedAudit.userFullName})` : ''}
                  </Typography>
                </Grid>

                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="text.secondary">
                    Entity / Record
                  </Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {selectedAudit.entityName} : <span style={{ fontFamily: 'monospace' }}>{selectedAudit.entityId || 'N/A'}</span>
                  </Typography>
                </Grid>

                <Grid item xs={12} sm={4}>
                  <Typography variant="caption" color="text.secondary">
                    Status
                  </Typography>
                  <Box sx={{ mt: 0.5 }}>
                    <Chip
                      label={selectedAudit.status}
                      size="small"
                      color={selectedAudit.status === 'SUCCESS' ? 'success' : 'error'}
                    />
                  </Box>
                </Grid>

                {selectedAudit.description && (
                  <Grid item xs={12}>
                    <Typography variant="caption" color="text.secondary">
                      Description
                    </Typography>
                    <Typography variant="body2" sx={{ bgcolor: 'var(--rbg-bg-muted)', p: 1.5, borderRadius: 1.5 }}>
                      {selectedAudit.description}
                    </Typography>
                  </Grid>
                )}

                <Grid item xs={12} sm={6}>
                  <Typography variant="caption" color="text.secondary">
                    Client IP Address
                  </Typography>
                  <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                    {selectedAudit.ipAddress || 'Unavailable'}
                  </Typography>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Typography variant="caption" color="text.secondary">
                    User Agent
                  </Typography>
                  <Typography variant="body2" sx={{ fontSize: '0.8rem', color: '#64748b' }} noWrap>
                    {selectedAudit.userAgent || 'Standard Browser Client'}
                  </Typography>
                </Grid>
              </Grid>

              <Divider sx={{ my: 2 }} />

              {/* Before & After JSON Viewer */}
              <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5, color: 'var(--rbg-text-secondary)' }}>
                State Comparison (Before & After)
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <Card variant="outlined" sx={{ bgcolor: '#fff1f2', borderColor: '#fecdd3' }}>
                    <CardContent sx={{ p: 2 }}>
                      <Typography variant="caption" fontWeight={700} color="#e11d48">
                        OLD VALUES (BEFORE)
                      </Typography>
                      <Box
                        component="pre"
                        sx={{
                          mt: 1,
                          p: 1.5,
                          bgcolor: 'var(--rbg-bg-surface)',
                          borderRadius: 1.5,
                          border: '1px solid #fecdd3',
                          fontSize: '0.78rem',
                          fontFamily: 'monospace',
                          maxHeight: 200,
                          overflow: 'auto',
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word',
                          m: 0,
                        }}
                      >
                        {formatJson(selectedAudit.oldValues)}
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Card variant="outlined" sx={{ bgcolor: 'var(--rbg-bg-soft-green)', borderColor: '#bbf7d0' }}>
                    <CardContent sx={{ p: 2 }}>
                      <Typography variant="caption" fontWeight={700} color="#16a34a">
                        NEW VALUES (AFTER)
                      </Typography>
                      <Box
                        component="pre"
                        sx={{
                          mt: 1,
                          p: 1.5,
                          bgcolor: 'var(--rbg-bg-surface)',
                          borderRadius: 1.5,
                          border: '1px solid #bbf7d0',
                          fontSize: '0.78rem',
                          fontFamily: 'monospace',
                          maxHeight: 200,
                          overflow: 'auto',
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word',
                          m: 0,
                        }}
                      >
                        {formatJson(selectedAudit.newValues)}
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDetailsOpen(false)} sx={{ textTransform: 'none' }}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AuditLogsPage;
