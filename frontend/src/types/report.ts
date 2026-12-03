export type ReportType =
  // 1. Student Reports
  | 'STUDENT_MASTER'
  | 'COURSE_WISE_STUDENT'
  | 'BATCH_WISE_STUDENT'
  | 'JOB_GUARANTEE_STUDENT'
  // 2. Attendance Reports
  | 'DAILY_ATTENDANCE'
  | 'MONTHLY_ATTENDANCE'
  | 'LOW_ATTENDANCE'
  | 'JOB_GUARANTEE_ATTENDANCE'
  // 3. Exam Reports
  | 'EXAM_RESULT'
  | 'STUDENT_EXAM_PERFORMANCE'
  | 'LOW_EXAM_PERFORMANCE'
  // 4. Fee & Payment Reports
  | 'FEE_SUMMARY'
  | 'PAYMENT_COLLECTION'
  | 'OUTSTANDING_FEES'
  | 'OVERDUE_FEES'
  // 5. Course & Batch Reports
  | 'BATCH_SUMMARY'
  | 'COURSE_SUMMARY'
  // 6. Eligibility Engine Reports
  | 'ELIGIBILITY_REPORT';

export interface ReportMeta {
  type: ReportType;
  displayName: string;
  category: 'Students' | 'Attendance' | 'Exams' | 'Fees & Payments' | 'Academic Summary' | 'Eligibility';
  description: string;
  requiredPermission?: string;
}

export const REPORT_REGISTRY: ReportMeta[] = [
  // Students
  { type: 'STUDENT_MASTER', displayName: 'Student Master Report', category: 'Students', description: 'Complete student academic profile details' },
  { type: 'COURSE_WISE_STUDENT', displayName: 'Course-wise Student Report', category: 'Students', description: 'Students organized by enrolled course' },
  { type: 'BATCH_WISE_STUDENT', displayName: 'Batch-wise Student Report', category: 'Students', description: 'Students organized by batch cohort' },
  { type: 'JOB_GUARANTEE_STUDENT', displayName: 'Job Guarantee Student Report', category: 'Students', description: 'Enrolled Job Guarantee candidates' },

  // Attendance
  { type: 'DAILY_ATTENDANCE', displayName: 'Daily Attendance Report', category: 'Attendance', description: 'Daily attendance marking with statuses and remarks' },
  { type: 'MONTHLY_ATTENDANCE', displayName: 'Monthly Attendance Report', category: 'Attendance', description: 'Monthly working days, presence, absence, and %' },
  { type: 'LOW_ATTENDANCE', displayName: 'Low Attendance Report', category: 'Attendance', description: 'Students below attendance threshold (default <75%)' },
  { type: 'JOB_GUARANTEE_ATTENDANCE', displayName: 'Job Guarantee Attendance Report', category: 'Attendance', description: 'Attendance logs for Job Guarantee program' },

  // Exams
  { type: 'EXAM_RESULT', displayName: 'Exam Result Report', category: 'Exams', description: 'Individual student exam attempt scores & outcomes' },
  { type: 'STUDENT_EXAM_PERFORMANCE', displayName: 'Student Exam Performance Report', category: 'Exams', description: 'Aggregated average scores and pass rates per examinee' },
  { type: 'LOW_EXAM_PERFORMANCE', displayName: 'Low Exam Performance Report', category: 'Exams', description: 'Examinees scoring below pass threshold' },

  // Fees & Payments
  { type: 'FEE_SUMMARY', displayName: 'Fee Summary Report', category: 'Fees & Payments', description: 'Course and JG fee ledgers, discounts, and balances', requiredPermission: 'FEE_VIEW' },
  { type: 'PAYMENT_COLLECTION', displayName: 'Payment Collection Report', category: 'Fees & Payments', description: 'Payment receipts, dates, modes, and transaction references', requiredPermission: 'PAYMENT_VIEW' },
  { type: 'OUTSTANDING_FEES', displayName: 'Outstanding Fees Report', category: 'Fees & Payments', description: 'Students with pending unpaid fee balances', requiredPermission: 'FEE_VIEW' },
  { type: 'OVERDUE_FEES', displayName: 'Overdue Fees Report', category: 'Fees & Payments', description: 'Overdue fee accounts where due date has passed', requiredPermission: 'FEE_VIEW' },

  // Academic Summary
  { type: 'BATCH_SUMMARY', displayName: 'Batch Summary Report', category: 'Academic Summary', description: 'Batch lifecycle, timeline, and student distribution' },
  { type: 'COURSE_SUMMARY', displayName: 'Course Summary Report', category: 'Academic Summary', description: 'Course offerings, active batches, and total enrollments' },

  // Eligibility
  { type: 'ELIGIBILITY_REPORT', displayName: 'Eligibility Report', category: 'Eligibility', description: 'Real-time rule evaluations, attendance %, exam score %, fee balances, and explainable reasons', requiredPermission: 'ELIGIBILITY_VIEW' },
];

export interface ReportFilter {
  courseId?: number;
  batchId?: number;
  studentId?: number;
  search?: string;

  studentStatus?: string;
  jobGuarantee?: boolean;

  attendanceDate?: string;
  monthYear?: string;
  programType?: string;
  attendanceStatus?: string;
  attendanceThreshold?: number;

  examId?: number;
  examResult?: string;
  examThreshold?: number;

  feeStatus?: string;
  paymentMethod?: string;

  fromDate?: string;
  toDate?: string;

  page?: number;
  size?: number;
  sortBy?: string;
  sortDirection?: 'ASC' | 'DESC';
}

export interface ReportSummary {
  totalRecords: number;
  primaryMetricLabel?: string;
  primaryMetricValue?: string;
  secondaryMetricLabel?: string;
  secondaryMetricValue?: string;
  tertiaryMetricLabel?: string;
  tertiaryMetricValue?: string;
  quaternaryMetricLabel?: string;
  quaternaryMetricValue?: string;
  additionalMetrics?: Record<string, any>;
}

export interface ReportPageResponse<T = any> {
  reportType: ReportType;
  reportTitle: string;
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  summary: ReportSummary;
  appliedFilters: Record<string, string>;
}
