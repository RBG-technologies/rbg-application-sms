export interface Course {
  id: number;
  courseName: string;
  description?: string;
  duration: string;
  fee: number;
  active: boolean;
  totalBatches?: number;
  activeBatches?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateCoursePayload {
  courseName: string;
  description?: string;
  duration: string;
  fee: number;
  active?: boolean;
}

export interface UpdateCoursePayload {
  courseName: string;
  description?: string;
  duration: string;
  fee: number;
}
