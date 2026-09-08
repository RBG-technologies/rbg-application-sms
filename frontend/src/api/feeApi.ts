import client from './client';
import {
  StudentFee,
  StudentFeeProfile,
  CreateStudentFeeRequest,
  UpdateStudentFeeRequest,
  BatchAssignFeeRequest,
  SystemFeeDashboard,
  BatchFinancialSummary,
  CourseFinancialSummary,
  JobGuaranteeFinancialSummary,
  FeeType,
  FeeStatus,
} from '../types/fee';

export interface FeeSearchParams {
  search?: string;
  courseId?: number;
  batchId?: number;
  feeType?: FeeType;
  status?: FeeStatus;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export const feeApi = {
  getFees: async (params?: FeeSearchParams) => {
    const response = await client.get('/fees', { params });
    return response.data;
  },

  getFeeById: async (id: number): Promise<StudentFee> => {
    const response = await client.get(`/fees/${id}`);
    return response.data.data;
  },

  createFee: async (payload: CreateStudentFeeRequest): Promise<StudentFee> => {
    const response = await client.post('/fees', payload);
    return response.data.data;
  },

  updateFee: async (id: number, payload: UpdateStudentFeeRequest): Promise<StudentFee> => {
    const response = await client.put(`/fees/${id}`, payload);
    return response.data.data;
  },

  batchAssignFee: async (payload: BatchAssignFeeRequest): Promise<StudentFee[]> => {
    const response = await client.post('/fees/batch-assign', payload);
    return response.data.data;
  },

  getStudentFees: async (studentId: number): Promise<StudentFeeProfile> => {
    const response = await client.get(`/students/${studentId}/fees`);
    return response.data.data;
  },

  getMyFees: async (): Promise<StudentFeeProfile> => {
    const response = await client.get('/student/fees/my-fees');
    return response.data.data;
  },

  getSystemDashboard: async (): Promise<SystemFeeDashboard> => {
    const response = await client.get('/fees/dashboard/summary');
    return response.data.data;
  },

  getBatchSummary: async (batchId: number): Promise<BatchFinancialSummary> => {
    const response = await client.get(`/fees/batch/${batchId}/summary`);
    return response.data.data;
  },

  getCourseSummary: async (courseId: number): Promise<CourseFinancialSummary> => {
    const response = await client.get(`/fees/course/${courseId}/summary`);
    return response.data.data;
  },

  getJobGuaranteeSummary: async (): Promise<JobGuaranteeFinancialSummary> => {
    const response = await client.get('/fees/job-guarantee/summary');
    return response.data.data;
  },
};

export default feeApi;
