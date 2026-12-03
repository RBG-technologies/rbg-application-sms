export type BatchStatus = 'PLANNED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';

export interface Batch {
  id: number;
  batchNumber: number;
  batchName: string;
  courseId: number;
  courseName: string;
  courseFee?: number;
  startDate: string;
  endDate?: string;
  timing: string;
  trainerName?: string;
  trainerUserId?: number;
  trainerUserName?: string;
  maxCapacity?: number;
  enrolledStudents?: number;
  availableSeats?: number;
  status: BatchStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateBatchPayload {
  batchNumber: number;
  batchName: string;
  courseId: number;
  startDate: string;
  endDate?: string;
  timing: string;
  trainerName?: string;
  trainerUserId?: number;
  maxCapacity?: number;
  status?: BatchStatus;
}

export interface UpdateBatchPayload {
  batchNumber: number;
  batchName: string;
  courseId: number;
  startDate: string;
  endDate?: string;
  timing: string;
  trainerName?: string;
  trainerUserId?: number;
  maxCapacity?: number;
  status?: BatchStatus;
}

export interface Batch360Student {
  id: number;
  studentCode: string;
  fullName: string;
  phone: string;
  email: string;
  status: string;
  jobGuarantee: boolean;
  attendancePercentage: number;
  examAverage: number;
  feeBalance: number;
}

export interface Batch360 {
  id: number;
  batchNumber: number;
  batchName: string;
  courseId: number;
  courseName: string;
  courseFee: number;
  startDate: string;
  endDate?: string;
  timing: string;
  status: BatchStatus;
  maxCapacity: number;
  enrolledStudents: number;
  availableSeats: number;
  occupancyPercentage: number;
  trainerUserId?: number;
  trainerUserName?: string;
  trainerName?: string;
  attendanceRate: number;
  examAverage: number;
  totalFeesReceivable: number;
  totalFeesCollected: number;
  totalFeesPending: number;
  jobGuaranteeCount: number;
  students: Batch360Student[];
}
