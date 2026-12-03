export type EligibilityContext = 'GENERAL' | 'JOB_GUARANTEE';

export type EligibilityStatus = 'ELIGIBLE' | 'NOT_ELIGIBLE' | 'NOT_EVALUATED';

export interface RuleEvaluation {
  ruleName: string;
  eligible: boolean;
  status: EligibilityStatus;
  actualValue: string;
  requiredValue: string;
  actualNumeric?: number;
  requiredNumeric?: number;
  details?: string;
}

export interface StudentEligibility {
  studentId: number;
  studentCode: string;
  studentName: string;
  courseName: string;
  batchName: string;
  studentStatus: string;
  context: EligibilityContext;
  overallEligible: boolean;
  overallStatus: EligibilityStatus;
  attendance: RuleEvaluation;
  exam: RuleEvaluation;
  fees: RuleEvaluation;
  jobGuarantee?: RuleEvaluation;
  reasons: string[];
  evaluatedAt: string;
}

export interface EligibilitySummary {
  totalEvaluated: number;
  eligibleCount: number;
  notEligibleCount: number;
  notEvaluatedCount: number;
  attendanceFailures?: number;
  attendanceFailureCount?: number;
  examFailures?: number;
  examFailureCount?: number;
  feeFailures?: number;
  feeFailureCount?: number;
  jobGuaranteeFailures?: number;
  jobGuaranteeFailureCount?: number;
  statusFailures?: number;
  requiredAttendancePercentage: number;
  requiredExamPercentage: number;
}

export interface BulkEligibilityFilter {
  courseId?: number;
  batchId?: number;
  context?: EligibilityContext;
  overallStatus?: EligibilityStatus;
  studentStatus?: string;
  search?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export interface EligibilityPageResponse {
  content: StudentEligibility[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
  summary: EligibilitySummary;
}
