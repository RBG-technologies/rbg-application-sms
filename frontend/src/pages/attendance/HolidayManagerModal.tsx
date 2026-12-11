import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Box,
  Stack,
  MenuItem,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip
} from '@mui/material';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import { holidayApi } from '../../api/holidayApi';
import { HolidayDto } from '../../types/holiday';
import { CalendarDayType, ProgramType } from '../../types/attendance';

interface HolidayManagerModalProps {
  open: boolean;
  onClose: () => void;
  onHolidaysChanged: () => void;
}

export const HolidayManagerModal: React.FC<HolidayManagerModalProps> = ({
  open,
  onClose,
  onHolidaysChanged
}) => {
  const [holidays, setHolidays] = useState<HolidayDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [holidayDate, setHolidayDate] = useState(new Date().toISOString().split('T')[0]);
  const [holidayName, setHolidayName] = useState('');
  const [dayType, setDayType] = useState<CalendarDayType>('HOLIDAY');
  const [programType, setProgramType] = useState<string>('ALL');
  const [remarks, setRemarks] = useState('');
  const [creating, setCreating] = useState(false);

  const fetchHolidays = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await holidayApi.getHolidays();
      setHolidays(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch holidays');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchHolidays();
    }
  }, [open]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holidayName.trim()) return;

    try {
      setCreating(true);
      setError(null);
      await holidayApi.createHoliday({
        holidayDate,
        holidayName: holidayName.trim(),
        dayType,
        programType: programType === 'ALL' ? undefined : (programType as ProgramType),
        remarks: remarks.trim() || undefined
      });
      setHolidayName('');
      setRemarks('');
      await fetchHolidays();
      onHolidaysChanged();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to add holiday');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      setError(null);
      await holidayApi.deleteHoliday(id);
      await fetchHolidays();
      onHolidaysChanged();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete holiday');
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, bgcolor: 'var(--rbg-bg-subtle)', borderBottom: '1px solid var(--rbg-border)' }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <EventBusyIcon color="primary" />
          <span>Holidays & Class Calendar Overrides</span>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ pt: 3 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Typography variant="body2" color="text.secondary" mb={2}>
          Configure institute holidays, declare No-Class dates, or override a Sunday to allow class attendance.
        </Typography>

        {/* Create Form */}
        <Box
          component="form"
          onSubmit={handleCreate}
          sx={{
            p: 2,
            mb: 3,
            bgcolor: 'var(--rbg-bg-subtle)',
            border: '1px solid var(--rbg-border)',
            borderRadius: 2
          }}
        >
          <Typography variant="subtitle2" fontWeight={700} mb={1.5} color="var(--rbg-text-primary)">
            Add Holiday or Day Override
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} mb={1.5}>
            <TextField
              size="small"
              type="date"
              label="Date"
              value={holidayDate}
              onChange={(e) => setHolidayDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              required
              sx={{ minWidth: 160 }}
            />
            <TextField
              size="small"
              label="Name / Reason"
              placeholder="e.g. Independence Day or Weekend Workshop"
              value={holidayName}
              onChange={(e) => setHolidayName(e.target.value)}
              required
              fullWidth
            />
            <TextField
              select
              size="small"
              label="Day Type"
              value={dayType}
              onChange={(e) => setDayType(e.target.value as CalendarDayType)}
              sx={{ minWidth: 160 }}
            >
              <MenuItem value="HOLIDAY">HOLIDAY</MenuItem>
              <MenuItem value="NO_CLASS">NO_CLASS</MenuItem>
              <MenuItem value="SUNDAY_OVERRIDE">SUNDAY_OVERRIDE</MenuItem>
            </TextField>
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems="center">
            <TextField
              select
              size="small"
              label="Applicable Program"
              value={programType}
              onChange={(e) => setProgramType(e.target.value)}
              sx={{ minWidth: 180 }}
            >
              <MenuItem value="ALL">All Programs</MenuItem>
              <MenuItem value="MAIN_COURSE">Main Course Only</MenuItem>
              <MenuItem value="JOB_GUARANTEE">Job Guarantee Only</MenuItem>
            </TextField>
            <TextField
              size="small"
              label="Remarks (Optional)"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              fullWidth
            />
            <Button
              type="submit"
              variant="contained"
              disabled={creating || !holidayName.trim()}
              startIcon={creating ? <CircularProgress size={16} /> : <AddIcon />}
              sx={{ bgcolor: '#1e40af', textTransform: 'none', px: 3, whiteSpace: 'nowrap' }}
            >
              Add Event
            </Button>
          </Stack>
        </Box>

        {/* Existing Holidays Table */}
        <TableContainer sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2, maxHeight: 300 }}>
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: 'var(--rbg-bg-muted)' }}>
                <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Name / Reason</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Day Type</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Scope</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Remarks</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 3 }}>
                    <CircularProgress size={24} />
                  </TableCell>
                </TableRow>
              ) : holidays.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                    No institute calendar events or overrides registered.
                  </TableCell>
                </TableRow>
              ) : (
                holidays.map((h) => (
                  <TableRow key={h.id} hover>
                    <TableCell sx={{ fontWeight: 600 }}>{h.holidayDate}</TableCell>
                    <TableCell>{h.holidayName}</TableCell>
                    <TableCell>
                      <Chip
                        label={h.dayType}
                        size="small"
                        color={
                          h.dayType === 'HOLIDAY'
                            ? 'error'
                            : h.dayType === 'SUNDAY_OVERRIDE'
                            ? 'success'
                            : 'warning'
                        }
                        sx={{ fontWeight: 600, fontSize: '0.75rem' }}
                      />
                    </TableCell>
                    <TableCell>{h.programType ? h.programType : 'All Programs'}</TableCell>
                    <TableCell>{h.remarks || '-'}</TableCell>
                    <TableCell align="right">
                      <Tooltip title="Delete">
                        <IconButton size="small" color="error" onClick={() => handleDelete(h.id)}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5, bgcolor: 'var(--rbg-bg-subtle)', borderTop: '1px solid var(--rbg-border)' }}>
        <Button onClick={onClose} variant="outlined" color="inherit" sx={{ textTransform: 'none' }}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};
