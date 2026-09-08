export type JobGuaranteeStatus = 'ACTIVE' | 'COMPLETED' | 'DROPPED' | 'INACTIVE';

export interface JobGuaranteeEnrollmentDto {
  id: number;
  studentId: number;
  studentCode: string;
  studentName: string;
  phone: string;
  email: string;
  courseId: number;
  courseName: string;
  batchId: number;
  batchNumber: number;
  enrollmentDate: string;
  startDate: string;
  endDate?: string;
  status: JobGuaranteeStatus;
  remarks?: string;
}

export interface EnrollStudentsRequest {
  studentIds: number[];
  enrollmentDate: string;
  startDate: string;
  remarks?: string;
}

export interface UpdateEnrollmentStatusRequest {
  status: JobGuaranteeStatus;
  endDate?: string;
  remarks?: string;
}

export interface JobGuaranteeCandidateDto {
  studentId: number;
  studentCode: string;
  studentName: string;
  phone: string;
  email: string;
  courseId: number;
  courseName: string;
  batchId: number;
  batchNumber: number;
  isAlreadyEnrolled: boolean;
  currentEnrollmentStatus?: JobGuaranteeStatus;
}
