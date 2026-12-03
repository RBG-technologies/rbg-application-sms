import React from 'react';
import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Box,
  Typography,
  Chip,
  Skeleton,
  Alert,
} from '@mui/material';
import InboxIcon from '@mui/icons-material/Inbox';
import { ReportType } from '../../types/report';
import { formatCurrency, formatDate, formatPercentage } from '../../utils/formatters';

interface ColumnDef {
  id: string;
  label: string;
  align?: 'left' | 'center' | 'right';
  format?: (val: any, row?: any) => React.ReactNode;
}

interface ReportTableProps {
  reportType: ReportType;
  data: any[];
  totalElements: number;
  page: number;
  size: number;
  isLoading: boolean;
  error?: string | null;
  onPageChange: (newPage: number) => void;
  onRowsPerPageChange: (newSize: number) => void;
}

export const ReportTable: React.FC<ReportTableProps> = ({
  reportType,
  data,
  totalElements,
  page,
  size,
  isLoading,
  error,
  onPageChange,
  onRowsPerPageChange,
}) => {
  // Helper for status badge chips
  const renderStatusBadge = (val: string) => {
    if (!val) return '-';
    let color: 'success' | 'error' | 'warning' | 'info' | 'default' = 'default';
    const upper = val.toUpperCase();

    if (['ACTIVE', 'PAID', 'PRESENT', 'PASSED', 'PASS', 'SUCCESS', 'ELIGIBLE'].includes(upper)) {
      color = 'success';
    } else if (['DROPPED', 'OVERDUE', 'ABSENT', 'FAILED', 'FAIL', 'CANCELLED', 'INACTIVE', 'NOT ELIGIBLE', 'NOT_ELIGIBLE'].includes(upper)) {
      color = 'error';
    } else if (['PENDING', 'PARTIALLY_PAID', 'LEAVE', 'PLANNED', 'TOPIC_TEST'].includes(upper)) {
      color = 'warning';
    } else if (['COMPLETED'].includes(upper)) {
      color = 'info';
    }

    return (
      <Chip
        label={val}
        size="small"
        color={color}
        variant={color === 'default' ? 'outlined' : 'filled'}
        sx={{ fontWeight: 600, fontSize: '0.72rem', height: 22 }}
      />
    );
  };

  // Define columns dynamically per report type
  const getColumnsForReport = (type: ReportType): ColumnDef[] => {
    switch (type) {
      case 'STUDENT_MASTER':
      case 'COURSE_WISE_STUDENT':
      case 'BATCH_WISE_STUDENT':
        return [
          { id: 'studentCode', label: 'Student ID' },
          { id: 'studentName', label: 'Name' },
          { id: 'phone', label: 'Phone' },
          { id: 'email', label: 'Email' },
          { id: 'courseName', label: 'Course' },
          { id: 'batchNumber', label: 'Batch', align: 'center', format: (val) => val ? `Batch ${val}` : '-' },
          { id: 'qualification', label: 'Qualification' },
          { id: 'stream', label: 'Stream' },
          { id: 'passedOutYear', label: 'Passed Out', align: 'center' },
          { id: 'jobGuarantee', label: 'Job Guarantee', align: 'center', format: (val) => val ? 'YES' : 'NO' },
          { id: 'status', label: 'Status', align: 'center', format: renderStatusBadge },
        ];

      case 'JOB_GUARANTEE_STUDENT':
        return [
          { id: 'studentCode', label: 'Student ID' },
          { id: 'studentName', label: 'Student Name' },
          { id: 'phone', label: 'Phone' },
          { id: 'email', label: 'Email' },
          { id: 'mainCourseName', label: 'Main Course' },
          { id: 'mainBatchNumber', label: 'Batch', align: 'center', format: (val) => val ? `Batch ${val}` : '-' },
          { id: 'jobGuaranteeStatus', label: 'JG Status', align: 'center', format: renderStatusBadge },
          { id: 'enrollmentDate', label: 'Enrollment Date', align: 'center', format: (val) => formatDate(val) },
          { id: 'startDate', label: 'Start Date', align: 'center', format: (val) => formatDate(val) },
        ];

      case 'DAILY_ATTENDANCE':
        return [
          { id: 'studentCode', label: 'Student ID' },
          { id: 'studentName', label: 'Student Name' },
          { id: 'courseName', label: 'Course' },
          { id: 'batchNumber', label: 'Batch', align: 'center', format: (val) => val ? `Batch ${val}` : '-' },
          { id: 'programType', label: 'Program', align: 'center' },
          { id: 'attendanceDate', label: 'Date', align: 'center', format: (val) => formatDate(val) },
          { id: 'status', label: 'Status', align: 'center', format: renderStatusBadge },
          { id: 'remarks', label: 'Remarks' },
        ];

      case 'MONTHLY_ATTENDANCE':
      case 'LOW_ATTENDANCE':
      case 'JOB_GUARANTEE_ATTENDANCE':
        return [
          { id: 'studentCode', label: 'Student ID' },
          { id: 'studentName', label: 'Student Name' },
          { id: 'courseName', label: 'Course' },
          { id: 'batchNumber', label: 'Batch', align: 'center', format: (val) => val ? `Batch ${val}` : '-' },
          { id: 'monthYear', label: 'Period', align: 'center' },
          { id: 'workingDays', label: 'Working Days', align: 'right' },
          { id: 'presentCount', label: 'Present', align: 'right' },
          { id: 'absentCount', label: 'Absent', align: 'right' },
          { id: 'leaveCount', label: 'Leave', align: 'right' },
          {
            id: 'attendancePercentage',
            label: 'Attendance %',
            align: 'right',
            format: (val) => (
              <Typography
                variant="body2"
                fontWeight={700}
                color={val < 75 ? 'error.main' : 'success.main'}
              >
                {formatPercentage(val)}
              </Typography>
            ),
          },
        ];

      case 'EXAM_RESULT':
      case 'LOW_EXAM_PERFORMANCE':
        return [
          { id: 'studentCode', label: 'Student ID' },
          { id: 'studentName', label: 'Student Name' },
          { id: 'courseName', label: 'Course' },
          { id: 'batchNumber', label: 'Batch', align: 'center', format: (val) => val ? `Batch ${val}` : '-' },
          { id: 'examTitle', label: 'Exam Title' },
          { id: 'score', label: 'Score', align: 'right' },
          { id: 'maxMarks', label: 'Max Marks', align: 'right' },
          {
            id: 'percentage',
            label: 'Percentage',
            align: 'right',
            format: (val) => (
              <Typography
                variant="body2"
                fontWeight={700}
                color={val < 70 ? 'error.main' : 'success.main'}
              >
                {formatPercentage(val)}
              </Typography>
            ),
          },
          { id: 'result', label: 'Outcome', align: 'center', format: renderStatusBadge },
          { id: 'submittedAt', label: 'Submitted At', align: 'center' },
        ];

      case 'STUDENT_EXAM_PERFORMANCE':
        return [
          { id: 'studentCode', label: 'Student ID' },
          { id: 'studentName', label: 'Student Name' },
          { id: 'courseName', label: 'Course' },
          { id: 'batchNumber', label: 'Batch', align: 'center', format: (val) => val ? `Batch ${val}` : '-' },
          { id: 'totalExamsAttempted', label: 'Exams Taken', align: 'right' },
          {
            id: 'averagePercentage',
            label: 'Average %',
            align: 'right',
            format: (val) => (
              <Typography
                variant="body2"
                fontWeight={700}
                color={val < 70 ? 'error.main' : 'success.main'}
              >
                {formatPercentage(val)}
              </Typography>
            ),
          },
          { id: 'passedCount', label: 'Passed', align: 'right' },
          { id: 'failedCount', label: 'Failed', align: 'right' },
        ];

      case 'FEE_SUMMARY':
        return [
          { id: 'studentCode', label: 'Student ID' },
          { id: 'studentName', label: 'Student Name' },
          { id: 'courseName', label: 'Course' },
          { id: 'batchNumber', label: 'Batch', align: 'center', format: (val) => val ? `Batch ${val}` : '-' },
          { id: 'feeType', label: 'Fee Type', align: 'center' },
          { id: 'totalFee', label: 'Total Fee', align: 'right', format: (val) => formatCurrency(val) },
          { id: 'discountAmount', label: 'Discount', align: 'right', format: (val) => formatCurrency(val) },
          { id: 'finalPayable', label: 'Final Payable', align: 'right', format: (val) => formatCurrency(val) },
          { id: 'paidAmount', label: 'Paid', align: 'right', format: (val) => formatCurrency(val) },
          {
            id: 'outstandingBalance',
            label: 'Outstanding',
            align: 'right',
            format: (val) => (
              <Typography
                variant="body2"
                fontWeight={700}
                color={val > 0 ? 'error.main' : 'text.primary'}
              >
                {formatCurrency(val)}
              </Typography>
            ),
          },
          { id: 'dueDate', label: 'Due Date', align: 'center', format: (val) => formatDate(val) },
          { id: 'status', label: 'Status', align: 'center', format: renderStatusBadge },
        ];

      case 'PAYMENT_COLLECTION':
        return [
          { id: 'receiptNumber', label: 'Receipt No.' },
          { id: 'paymentDate', label: 'Date', align: 'center', format: (val) => formatDate(val) },
          { id: 'studentCode', label: 'Student ID' },
          { id: 'studentName', label: 'Student Name' },
          { id: 'courseName', label: 'Course' },
          { id: 'batchNumber', label: 'Batch', align: 'center', format: (val) => val ? `Batch ${val}` : '-' },
          {
            id: 'amount',
            label: 'Amount Paid',
            align: 'right',
            format: (val) => (
              <Typography variant="body2" fontWeight={700} color="success.main">
                {formatCurrency(val)}
              </Typography>
            ),
          },
          { id: 'paymentMethod', label: 'Method', align: 'center' },
          { id: 'status', label: 'Status', align: 'center', format: renderStatusBadge },
          { id: 'transactionReference', label: 'Ref / Cheque #' },
        ];

      case 'OUTSTANDING_FEES':
      case 'OVERDUE_FEES':
        return [
          { id: 'studentCode', label: 'Student ID' },
          { id: 'studentName', label: 'Student Name' },
          { id: 'courseName', label: 'Course' },
          { id: 'batchNumber', label: 'Batch', align: 'center', format: (val) => val ? `Batch ${val}` : '-' },
          { id: 'totalPayable', label: 'Total Payable', align: 'right', format: (val) => formatCurrency(val) },
          { id: 'paidAmount', label: 'Paid', align: 'right', format: (val) => formatCurrency(val) },
          {
            id: 'outstandingAmount',
            label: 'Pending Balance',
            align: 'right',
            format: (val) => (
              <Typography variant="body2" fontWeight={700} color="error.main">
                {formatCurrency(val)}
              </Typography>
            ),
          },
          { id: 'dueDate', label: 'Due Date', align: 'center', format: (val) => formatDate(val) },
          {
            id: 'daysOverdue',
            label: 'Days Overdue',
            align: 'right',
            format: (val) => (
              <Chip
                label={val ? `${val} days` : '0 days'}
                size="small"
                color={val > 0 ? 'error' : 'default'}
                sx={{ fontWeight: 700 }}
              />
            ),
          },
          { id: 'status', label: 'Status', align: 'center', format: renderStatusBadge },
        ];

      case 'BATCH_SUMMARY':
        return [
          { id: 'batchNumber', label: 'Batch #', align: 'center' },
          { id: 'batchName', label: 'Batch Name' },
          { id: 'courseName', label: 'Course' },
          { id: 'batchStatus', label: 'Status', align: 'center', format: renderStatusBadge },
          { id: 'startDate', label: 'Start Date', align: 'center', format: (val) => formatDate(val) },
          { id: 'endDate', label: 'End Date', align: 'center', format: (val) => formatDate(val) },
          { id: 'totalStudents', label: 'Total Enrolled', align: 'right' },
          { id: 'activeStudents', label: 'Active', align: 'right' },
          { id: 'completedStudents', label: 'Completed', align: 'right' },
          { id: 'droppedStudents', label: 'Dropped', align: 'right' },
          { id: 'jobGuaranteeStudents', label: 'Job Guarantee', align: 'right' },
        ];

      case 'COURSE_SUMMARY':
        return [
          { id: 'courseName', label: 'Course Name' },
          { id: 'active', label: 'Active', align: 'center', format: (val) => (val ? 'ACTIVE' : 'INACTIVE') },
          { id: 'totalBatches', label: 'Total Batches', align: 'right' },
          { id: 'activeBatches', label: 'Active Batches', align: 'right' },
          { id: 'totalStudents', label: 'Total Students', align: 'right' },
          { id: 'activeStudents', label: 'Active Students', align: 'right' },
          { id: 'completedStudents', label: 'Completed', align: 'right' },
          { id: 'jobGuaranteeStudents', label: 'Job Guarantee', align: 'right' },
        ];

      case 'ELIGIBILITY_REPORT':
        return [
          { id: 'studentCode', label: 'Student ID' },
          { id: 'studentName', label: 'Student Name' },
          { id: 'courseName', label: 'Course' },
          { id: 'batchNumber', label: 'Batch', align: 'center', format: (val) => (val ? `Batch ${val}` : '-') },
          { id: 'attendancePercentage', label: 'Attendance %', align: 'center', format: (val) => formatPercentage(val) },
          { id: 'examPercentage', label: 'Exam %', align: 'center', format: (val) => formatPercentage(val) },
          { id: 'outstandingBalance', label: 'Outstanding', align: 'right', format: (val) => formatCurrency(val) },
          { id: 'jobGuarantee', label: 'Job Guarantee', align: 'center', format: (val) => (val ? 'ACTIVE' : 'NONE') },
          { id: 'overallEligibility', label: 'Eligibility', align: 'center', format: renderStatusBadge },
          { id: 'reasons', label: 'Reasons / Notes' },
        ];

      default:
        return [];
    }
  };

  const columns = getColumnsForReport(reportType);

  if (error) {
    return (
      <Alert severity="error" sx={{ my: 3, borderRadius: 2 }}>
        {error}
      </Alert>
    );
  }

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
      <TableContainer sx={{ maxHeight: 650 }}>
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow>
              {columns.map((col) => (
                <TableCell
                  key={col.id}
                  align={col.align || 'left'}
                  sx={{
                    fontWeight: 700,
                    bgcolor: 'grey.100',
                    color: 'text.primary',
                    py: 1.5,
                    fontSize: '0.82rem',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {col.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {isLoading ? (
              // Loading Skeleton
              Array.from(new Array(6)).map((_, idx) => (
                <TableRow key={`skeleton-${idx}`}>
                  {columns.map((col) => (
                    <TableCell key={`cell-${col.id}-${idx}`}>
                      <Skeleton variant="text" width="80%" height={24} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : data.length === 0 ? (
              // Empty State
              <TableRow>
                <TableCell colSpan={columns.length} sx={{ py: 8, textAlign: 'center' }}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5 }}>
                    <InboxIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
                    <Typography variant="body1" fontWeight={600} color="text.secondary">
                      No records found for the selected filters.
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Try adjusting the filters above or clearing the search term.
                    </Typography>
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              // Real Data Rows
              data.map((row, rowIdx) => (
                <TableRow
                  key={`row-${row.id || row.studentId || row.attendanceId || row.attemptId || row.feeId || row.paymentId || rowIdx}`}
                  hover
                  sx={{
                    bgcolor: rowIdx % 2 === 1 ? 'action.hover' : 'inherit',
                    '&:last-child td, &:last-child th': { border: 0 },
                  }}
                >
                  {columns.map((col) => {
                    const val = row[col.id];
                    const content = col.format ? col.format(val, row) : (val !== null && val !== undefined ? String(val) : '-');
                    return (
                      <TableCell
                        key={`cell-${col.id}-${rowIdx}`}
                        align={col.align || 'left'}
                        sx={{ py: 1.2, fontSize: '0.85rem' }}
                      >
                        {content}
                      </TableCell>
                    );
                  })}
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
        rowsPerPage={size}
        page={page}
        onPageChange={(_, newPage) => onPageChange(newPage)}
        onRowsPerPageChange={(e) => onRowsPerPageChange(parseInt(e.target.value, 10))}
        sx={{ borderTop: '1px solid', borderColor: 'divider' }}
      />
    </Paper>
  );
};

export default ReportTable;
