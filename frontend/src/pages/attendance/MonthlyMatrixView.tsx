import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  Alert,
  Stack,
  TextField,
  MenuItem,
  Chip,
  Grid,
  Paper
} from '@mui/material';
import { attendanceApi } from '../../api/attendanceApi';
import { MonthlyAttendanceMatrixDto, ProgramType } from '../../types/attendance';

interface MonthlyMatrixViewProps {
  programType: ProgramType;
  batchId?: number;
  courseId?: number;
}

export const MonthlyMatrixView: React.FC<MonthlyMatrixViewProps> = ({
  programType,
  batchId,
  courseId
}) => {
  const currentDate = new Date();
  const [year, setYear] = useState<number>(currentDate.getFullYear());
  const [month, setMonth] = useState<number>(currentDate.getMonth() + 1);
  const [matrixData, setMatrixData] = useState<MonthlyAttendanceMatrixDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMatrix = async () => {
    if (programType === 'MAIN_COURSE' && !batchId) {
      setMatrixData(null);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await attendanceApi.getMonthlyMatrix(year, month, programType, batchId, courseId);
      setMatrixData(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load monthly matrix');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatrix();
  }, [year, month, programType, batchId, courseId]);

  const months = [
    { value: 1, name: 'January' },
    { value: 2, name: 'February' },
    { value: 3, name: 'March' },
    { value: 4, name: 'April' },
    { value: 5, name: 'May' },
    { value: 6, name: 'June' },
    { value: 7, name: 'July' },
    { value: 8, name: 'August' },
    { value: 9, name: 'September' },
    { value: 10, name: 'October' },
    { value: 11, name: 'November' },
    { value: 12, name: 'December' }
  ];

  const getStatusBg = (status: string) => {
    switch (status) {
      case 'P':
        return '#dcfce7'; // green
      case 'A':
        return '#fee2e2'; // red
      case 'L':
        return '#fef3c7'; // yellow
      case 'S':
        return '#e0f2fe'; // light blue (Sunday)
      case 'H':
        return '#f3e8ff'; // purple (Holiday)
      case 'NC':
        return '#f1f5f9'; // grey (No Class)
      default:
        return 'transparent';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'P':
        return '#166534';
      case 'A':
        return '#991b1b';
      case 'L':
        return '#92400e';
      case 'S':
        return '#0369a1';
      case 'H':
        return '#6b21a8';
      case 'NC':
        return '#64748b';
      default:
        return '#94a3b8';
    }
  };

  if (programType === 'MAIN_COURSE' && !batchId) {
    return (
      <Alert severity="info" sx={{ mt: 2 }}>
        Please select a course and batch above to view the monthly attendance matrix.
      </Alert>
    );
  }

  return (
    <Box sx={{ mt: 3 }}>
      {/* Month & Year Selectors */}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} mb={3} alignItems="center">
        <TextField
          select
          size="small"
          label="Month"
          value={month}
          onChange={(e) => setMonth(Number(e.target.value))}
          sx={{ minWidth: 150 }}
        >
          {months.map((m) => (
            <MenuItem key={m.value} value={m.value}>
              {m.name}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          size="small"
          label="Year"
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          sx={{ minWidth: 120 }}
        >
          {[2024, 2025, 2026, 2027].map((y) => (
            <MenuItem key={y} value={y}>
              {y}
            </MenuItem>
          ))}
        </TextField>

        {/* Legend */}
        <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ ml: 'auto !important' }}>
          <Chip label="P: Present" size="small" sx={{ bgcolor: 'var(--rbg-bg-soft-green)', color: '#166534', fontWeight: 600 }} />
          <Chip label="A: Absent" size="small" sx={{ bgcolor: '#fee2e2', color: '#991b1b', fontWeight: 600 }} />
          <Chip label="L: Leave" size="small" sx={{ bgcolor: '#fef3c7', color: '#92400e', fontWeight: 600 }} />
          <Chip label="S: Sunday" size="small" sx={{ bgcolor: '#e0f2fe', color: 'var(--rbg-text-accent)', fontWeight: 600 }} />
          <Chip label="H: Holiday" size="small" sx={{ bgcolor: '#f3e8ff', color: '#6b21a8', fontWeight: 600 }} />
          <Chip label="NC: No Class" size="small" sx={{ bgcolor: 'var(--rbg-bg-muted)', color: '#64748b', fontWeight: 600 }} />
        </Stack>
      </Stack>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : matrixData ? (
        <>
          {/* Summary Cards */}
          <Grid container spacing={2} mb={3}>
            <Grid item xs={6} sm={3} md={1.5}>
              <Paper variant="outlined" sx={{ p: 1.5, textAlign: 'center', bgcolor: 'var(--rbg-bg-subtle)' }}>
                <Typography variant="caption" color="text.secondary">Total Days</Typography>
                <Typography variant="h6" fontWeight={700}>{matrixData.daysInMonth}</Typography>
              </Paper>
            </Grid>
            <Grid item xs={6} sm={3} md={1.5}>
              <Paper variant="outlined" sx={{ p: 1.5, textAlign: 'center', bgcolor: 'var(--rbg-bg-subtle)' }}>
                <Typography variant="caption" color="text.secondary">Class Days</Typography>
                <Typography variant="h6" fontWeight={700} color="primary.main">{matrixData.overallSummary.classDays}</Typography>
              </Paper>
            </Grid>
            <Grid item xs={6} sm={3} md={1.5}>
              <Paper variant="outlined" sx={{ p: 1.5, textAlign: 'center', bgcolor: 'var(--rbg-bg-subtle)' }}>
                <Typography variant="caption" color="text.secondary">Sundays</Typography>
                <Typography variant="h6" fontWeight={700} color="var(--rbg-text-accent)">{matrixData.overallSummary.sundays}</Typography>
              </Paper>
            </Grid>
            <Grid item xs={6} sm={3} md={1.5}>
              <Paper variant="outlined" sx={{ p: 1.5, textAlign: 'center', bgcolor: 'var(--rbg-bg-subtle)' }}>
                <Typography variant="caption" color="text.secondary">Holidays</Typography>
                <Typography variant="h6" fontWeight={700} color="#6b21a8">{matrixData.overallSummary.holidays}</Typography>
              </Paper>
            </Grid>
            <Grid item xs={6} sm={3} md={2}>
              <Paper variant="outlined" sx={{ p: 1.5, textAlign: 'center', bgcolor: 'var(--rbg-bg-subtle)' }}>
                <Typography variant="caption" color="text.secondary">Total Present</Typography>
                <Typography variant="h6" fontWeight={700} color="success.main">{matrixData.overallSummary.present}</Typography>
              </Paper>
            </Grid>
            <Grid item xs={6} sm={3} md={2}>
              <Paper variant="outlined" sx={{ p: 1.5, textAlign: 'center', bgcolor: 'var(--rbg-bg-subtle)' }}>
                <Typography variant="caption" color="text.secondary">Total Absent</Typography>
                <Typography variant="h6" fontWeight={700} color="error.main">{matrixData.overallSummary.absent}</Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
              <Paper variant="outlined" sx={{ p: 1.5, textAlign: 'center', bgcolor: 'var(--rbg-bg-soft-blue)' }}>
                <Typography variant="caption" color="text.secondary">Overall %</Typography>
                <Typography variant="h6" fontWeight={800} color="var(--rbg-text-accent)">
                  {matrixData.overallSummary.attendancePercentage}%
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          {/* Monthly Matrix Grid */}
          <TableContainer component={Card} sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2 }}>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: 'var(--rbg-bg-muted)' }}>
                  <TableCell sx={{ fontWeight: 700, minWidth: 120 }}>Student ID</TableCell>
                  <TableCell sx={{ fontWeight: 700, minWidth: 150 }}>Student Name</TableCell>
                  <TableCell sx={{ fontWeight: 700, minWidth: 120 }}>Course / Batch</TableCell>
                  {matrixData.days.map((d) => (
                    <TableCell
                      key={d.dayOfMonth}
                      align="center"
                      sx={{
                        fontWeight: 700,
                        p: 0.5,
                        minWidth: 32,
                        bgcolor: d.isSunday ? '#e0f2fe' : d.dayType === 'HOLIDAY' ? '#f3e8ff' : undefined
                      }}
                    >
                      <Box sx={{ fontSize: '0.75rem' }}>{d.dayOfMonth}</Box>
                      <Box sx={{ fontSize: '0.65rem', color: 'text.secondary' }}>{d.dayOfWeek.slice(0, 2)}</Box>
                    </TableCell>
                  ))}
                  <TableCell align="center" sx={{ fontWeight: 700, bgcolor: 'var(--rbg-bg-subtle)' }}>P</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, bgcolor: 'var(--rbg-bg-subtle)' }}>A</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, bgcolor: 'var(--rbg-bg-subtle)' }}>L</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, bgcolor: 'var(--rbg-bg-soft-blue)' }}>%</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {matrixData.students.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={matrixData.daysInMonth + 7} align="center" sx={{ py: 4 }}>
                      No active students found.
                    </TableCell>
                  </TableRow>
                ) : (
                  matrixData.students.map((student) => (
                    <TableRow key={student.studentId} hover>
                      <TableCell>
                        <Chip
                          label={student.studentCode}
                          size="small"
                          sx={{ bgcolor: '#1e3a8a', color: '#fff', fontWeight: 700, fontSize: '0.75rem' }}
                        />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{student.studentName}</TableCell>
                      <TableCell sx={{ fontSize: '0.8rem', color: 'text.secondary' }}>
                        {student.courseName} (#{student.batchNumber})
                      </TableCell>
                      {matrixData.days.map((d) => {
                        const status = student.dailyStatus[d.dayOfMonth] || '-';
                        return (
                          <TableCell
                            key={d.dayOfMonth}
                            align="center"
                            sx={{
                              p: 0.5,
                              bgcolor: getStatusBg(status),
                              color: getStatusColor(status),
                              fontWeight: 700,
                              fontSize: '0.75rem',
                              borderRight: '1px solid var(--rbg-border)'
                            }}
                          >
                            {status}
                          </TableCell>
                        );
                      })}
                      <TableCell align="center" sx={{ fontWeight: 700, color: 'success.main' }}>
                        {student.presentCount}
                      </TableCell>
                      <TableCell align="center" sx={{ fontWeight: 700, color: 'error.main' }}>
                        {student.absentCount}
                      </TableCell>
                      <TableCell align="center" sx={{ fontWeight: 700, color: 'warning.main' }}>
                        {student.leaveCount}
                      </TableCell>
                      <TableCell align="center" sx={{ fontWeight: 800, color: 'var(--rbg-text-accent)' }}>
                        {student.attendancePercentage}%
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </>
      ) : null}
    </Box>
  );
};
