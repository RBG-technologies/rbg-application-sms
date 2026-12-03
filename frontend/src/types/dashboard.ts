import { StudentStatus } from './student';

export interface DashboardFilter {
  courseId?: number;
  batchId?: number;
  studentStatus?: StudentStatus;
  jobGuarantee?: boolean;
  fromDate?: string;
  toDate?: string;
}

export interface StudentKpi {
  totalStudents: number;
  activeStudents: number;
  inactiveStudents: number;
  completedStudents: number;
  droppedStudents: number;
  placedStudents: number;
}

export interface CourseStudentCount {
  courseId: number;
  courseName: string;
  studentCount: number;
}

export interface CourseKpi {
  totalCourses: number;
  activeCourses: number;
  inactiveCourses: number;
  courseDistribution: CourseStudentCount[];
}

export interface BatchSummaryItem {
  batchId: number;
  batchNumber: number;
  batchName: string;
  courseName: string;
  studentCount: number;
  status: 'PLANNED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
}

export interface BatchKpi {
  totalBatches: number;
  activeBatches: number;
  plannedBatches: number;
  completedBatches: number;
  cancelledBatches: number;
  batchList: BatchSummaryItem[];
}

export interface AttendanceKpi {
  overallPercentage: number;
  presentCount: number;
  absentCount: number;
  leaveCount: number;
}

export interface MonthlyAttendance {
  monthName: string;
  year: number;
  month: number;
  attendancePercentage: number;
  present: number;
  absent: number;
  leave: number;
}

export interface LowAttendanceStudent {
  studentId: number;
  studentCode: string;
  studentName: string;
  courseName: string;
  batchNumber?: number;
  attendancePercentage: number;
  belowThreshold: boolean;
  threshold: number;
}

export interface AttendanceAnalytics {
  summary: AttendanceKpi;
  monthlyTrend: MonthlyAttendance[];
  lowAttendanceStudents: LowAttendanceStudent[];
  threshold: number;
}

export interface JobGuaranteeCourseCount {
  courseName: string;
  studentCount: number;
}

export interface JobGuaranteeKpi {
  totalEnrolled: number;
  activeEnrolled: number;
  inactiveCompletedEnrolled: number;
  courseDistribution: JobGuaranteeCourseCount[];
}

export interface ExamKpi {
  totalExams: number;
  publishedExams: number;
  completedExams: number;
  averageScore: number;
  passedStudents: number;
  failedStudents: number;
}

export interface ExamPerformanceItem {
  examId: number;
  examName: string;
  averagePercentage: number;
  passPercentage: number;
  failPercentage: number;
  passedCount: number;
  failedCount: number;
  totalAttempts: number;
}

export interface LowExamStudent {
  studentId: number;
  studentCode: string;
  studentName: string;
  examName: string;
  score: number;
  percentage: number;
  result: string;
  passingPercentage: number;
}

export interface ExamAnalytics {
  summary: ExamKpi;
  examPerformance: ExamPerformanceItem[];
  lowPerformanceStudents: LowExamStudent[];
  passingThreshold: number;
}

export interface FeeKpi {
  totalFees: number;
  totalCollected: number;
  totalOutstanding: number;
  totalOverdue: number;
}

export interface MonthlyCollection {
  monthName: string;
  year: number;
  month: number;
  amount: number;
}

export interface OverdueFeeItem {
  feeId: number;
  studentId: number;
  studentCode: string;
  studentName: string;
  courseName: string;
  batchNumber?: number;
  totalPayable: number;
  paidAmount: number;
  outstandingAmount: number;
  dueDate: string;
  status: string;
}

export interface FeeAnalytics {
  summary: FeeKpi;
  monthlyCollections: MonthlyCollection[];
  overdueFees: OverdueFeeItem[];
}

export interface RecentActivity {
  id: number;
  action: string;
  description: string;
  entityName: string;
  entityId?: string;
  username: string;
  userFullName: string;
  timestamp: string;
}

export interface DashboardSummary {
  students?: StudentKpi;
  courses?: CourseKpi;
  batches?: BatchKpi;
  attendance?: AttendanceKpi;
  jobGuarantee?: JobGuaranteeKpi;
  exams?: ExamKpi;
  fees?: FeeKpi;
}

export interface CoursePerformanceSummary {
  courseId: number;
  courseName: string;
  totalStudents: number;
  activeStudents: number;
  averageAttendance: number;
  averageExamScore: number;
  totalFeesCollected: number;
}

export interface BatchOccupancySummary {
  batchId: number;
  batchNumber: number;
  batchName: string;
  courseName: string;
  maxCapacity: number;
  enrolledStudents: number;
  availableSeats: number;
  occupancyPercentage: number;
  trainerName: string;
  status: string;
}

export interface ManagementAnalytics {
  totalStudents: number;
  activeStudents: number;
  completedStudents: number;
  droppedStudents: number;
  placedStudents: number;
  completionRate: number;
  placementRate: number;
  dropoutRate: number;
  averageAttendanceRate: number;
  averageExamScore: number;
  totalRevenueReceivable: number;
  totalRevenueCollected: number;
  totalRevenueOutstanding: number;
  courseSummaries: CoursePerformanceSummary[];
  batchOccupancies: BatchOccupancySummary[];
}
