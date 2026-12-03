import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TablePagination,
  Box,
  Typography,
  IconButton,
  Tooltip,
  Skeleton,
  Chip,
  Stack,
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { StudentEligibility, EligibilityContext } from '../../types/eligibility';
import { EligibilityStatusChip } from './EligibilityStatusChip';

interface EligibilityTableProps {
  students: StudentEligibility[];
  context?: EligibilityContext;
  totalElements: number;
  page: number;
  rowsPerPage: number;
  onPageChange: (newPage: number) => void;
  onRowsPerPageChange: (newRowsPerPage: number) => void;
  onSelectStudent: (student: StudentEligibility) => void;
  isLoading?: boolean;
}

export const EligibilityTable: React.FC<EligibilityTableProps> = ({
  students,
  context = 'GENERAL',
  totalElements,
  page,
  rowsPerPage,
  onPageChange,
  onRowsPerPageChange,
  onSelectStudent,
  isLoading = false,
}) => {
  return (
    <Paper
      elevation={0}
      sx={{
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider',
        overflow: 'hidden',
        bgcolor: 'background.paper',
      }}
    >
      <TableContainer sx={{ minHeight: 380 }}>
        <Table stickyHeader sx={{ minWidth: 900 }}>
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'grey.50' }}>Student ID</TableCell>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'grey.50' }}>Student Name</TableCell>
              <TableCell sx={{ fontWeight: 700, bgcolor: 'grey.50' }}>Course / Batch</TableCell>
              <TableCell align="center" sx={{ fontWeight: 700, bgcolor: 'grey.50' }}>
                Attendance
              </TableCell>
              <TableCell align="center" sx={{ fontWeight: 700, bgcolor: 'grey.50' }}>
                Exam Score
              </TableCell>
              <TableCell align="center" sx={{ fontWeight: 700, bgcolor: 'grey.50' }}>
                Fee Balance
              </TableCell>
              {context === 'JOB_GUARANTEE' && (
                <TableCell align="center" sx={{ fontWeight: 700, bgcolor: 'grey.50' }}>
                  Job Guarantee
                </TableCell>
              )}
              <TableCell align="center" sx={{ fontWeight: 700, bgcolor: 'grey.50' }}>
                Overall Status
              </TableCell>
              <TableCell align="center" sx={{ fontWeight: 700, bgcolor: 'grey.50' }}>
                Action
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {isLoading ? (
              // Loading Skeleton
              Array.from(new Array(5)).map((_, index) => (
                <TableRow key={index}>
                  <TableCell><Skeleton width={80} /></TableCell>
                  <TableCell><Skeleton width={140} /></TableCell>
                  <TableCell><Skeleton width={120} /></TableCell>
                  <TableCell align="center"><Skeleton width={60} sx={{ mx: 'auto' }} /></TableCell>
                  <TableCell align="center"><Skeleton width={60} sx={{ mx: 'auto' }} /></TableCell>
                  <TableCell align="center"><Skeleton width={80} sx={{ mx: 'auto' }} /></TableCell>
                  {context === 'JOB_GUARANTEE' && (
                    <TableCell align="center"><Skeleton width={70} sx={{ mx: 'auto' }} /></TableCell>
                  )}
                  <TableCell align="center"><Skeleton width={90} sx={{ mx: 'auto' }} /></TableCell>
                  <TableCell align="center"><Skeleton width={40} sx={{ mx: 'auto' }} /></TableCell>
                </TableRow>
              ))
            ) : students.length === 0 ? (
              // Empty State
              <TableRow>
                <TableCell colSpan={context === 'JOB_GUARANTEE' ? 9 : 8} align="center" sx={{ py: 8 }}>
                  <Box sx={{ textAlign: 'center' }}>
                    <ErrorOutlineIcon color="action" sx={{ fontSize: 48, mb: 1, opacity: 0.6 }} />
                    <Typography variant="h6" color="text.secondary" fontWeight={600}>
                      No student eligibility records found
                    </Typography>
                    <Typography variant="body2" color="text.disabled" sx={{ mt: 0.5 }}>
                      Try adjusting your filters, searching for a different student ID, or resetting filter criteria.
                    </Typography>
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              // Data Rows
              students.map((row) => (
                <TableRow
                  key={row.studentId}
                  hover
                  sx={{
                    cursor: 'pointer',
                    '&:last-child td, &:last-child th': { border: 0 },
                    bgcolor: row.overallStatus === 'NOT_ELIGIBLE' ? 'rgba(211, 47, 47, 0.015)' : 'inherit',
                  }}
                  onClick={() => onSelectStudent(row)}
                >
                  {/* Student Code */}
                  <TableCell sx={{ fontWeight: 700, color: 'primary.main' }}>
                    {row.studentCode}
                  </TableCell>

                  {/* Student Name & Status */}
                  <TableCell>
                    <Typography variant="body2" fontWeight={600} color="text.primary">
                      {row.studentName}
                    </Typography>
                    <Chip
                      label={row.studentStatus}
                      size="small"
                      variant="outlined"
                      color={
                        row.studentStatus === 'ACTIVE'
                          ? 'success'
                          : row.studentStatus === 'COMPLETED'
                          ? 'primary'
                          : 'default'
                      }
                      sx={{ fontSize: '0.65rem', height: 18, mt: 0.3 }}
                    />
                  </TableCell>

                  {/* Course & Batch */}
                  <TableCell>
                    <Typography variant="body2" color="text.primary">
                      {row.courseName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {row.batchName}
                    </Typography>
                  </TableCell>

                  {/* Attendance */}
                  <TableCell align="center">
                    <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="center">
                      {row.attendance.eligible ? (
                        <CheckCircleIcon color="success" sx={{ fontSize: 16 }} />
                      ) : (
                        <CancelIcon color="error" sx={{ fontSize: 16 }} />
                      )}
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        color={row.attendance.eligible ? 'text.primary' : 'error.main'}
                      >
                        {row.attendance.actualValue}
                      </Typography>
                    </Stack>
                  </TableCell>

                  {/* Exam Score */}
                  <TableCell align="center">
                    <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="center">
                      {row.exam.eligible ? (
                        <CheckCircleIcon color="success" sx={{ fontSize: 16 }} />
                      ) : (
                        <CancelIcon color="error" sx={{ fontSize: 16 }} />
                      )}
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        color={row.exam.eligible ? 'text.primary' : 'error.main'}
                      >
                        {row.exam.actualValue}
                      </Typography>
                    </Stack>
                  </TableCell>

                  {/* Fee Balance */}
                  <TableCell align="center">
                    <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="center">
                      {row.fees.eligible ? (
                        <CheckCircleIcon color="success" sx={{ fontSize: 16 }} />
                      ) : (
                        <CancelIcon color="error" sx={{ fontSize: 16 }} />
                      )}
                      <Typography
                        variant="body2"
                        fontWeight={600}
                        color={row.fees.eligible ? 'success.main' : 'error.main'}
                      >
                        {row.fees.actualValue}
                      </Typography>
                    </Stack>
                  </TableCell>

                  {/* Job Guarantee (context only) */}
                  {context === 'JOB_GUARANTEE' && (
                    <TableCell align="center">
                      <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="center">
                        {row.jobGuarantee?.eligible ? (
                          <CheckCircleIcon color="success" sx={{ fontSize: 16 }} />
                        ) : (
                          <WarningAmberIcon color="warning" sx={{ fontSize: 16 }} />
                        )}
                        <Typography
                          variant="caption"
                          fontWeight={600}
                          color={row.jobGuarantee?.eligible ? 'success.main' : 'warning.dark'}
                        >
                          {row.jobGuarantee?.actualValue || 'Not Enrolled'}
                        </Typography>
                      </Stack>
                    </TableCell>
                  )}

                  {/* Overall Status */}
                  <TableCell align="center">
                    <EligibilityStatusChip status={row.overallStatus} />
                    {row.reasons && row.reasons.length > 0 && (
                      <Typography
                        variant="caption"
                        color="error.main"
                        sx={{ display: 'block', mt: 0.3, fontSize: '0.7rem' }}
                      >
                        {row.reasons.length} {row.reasons.length === 1 ? 'failure' : 'failures'}
                      </Typography>
                    )}
                  </TableCell>

                  {/* Actions */}
                  <TableCell align="center">
                    <Tooltip title="View Detailed Eligibility Breakdown">
                      <IconButton
                        size="small"
                        color="primary"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectStudent(row);
                        }}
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

      <TablePagination
        rowsPerPageOptions={[10, 25, 50, 100]}
        component="div"
        count={totalElements}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={(_, newPage) => onPageChange(newPage)}
        onRowsPerPageChange={(e) => onRowsPerPageChange(parseInt(e.target.value, 10))}
      />
    </Paper>
  );
};

export default EligibilityTable;
