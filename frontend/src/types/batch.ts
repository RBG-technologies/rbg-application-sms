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
  status?: BatchStatus;
}
