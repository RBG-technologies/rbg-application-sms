import client from './client';
import {
  EnrollStudentsRequest,
  JobGuaranteeCandidateDto,
  JobGuaranteeEnrollmentDto,
  JobGuaranteeStatus,
  UpdateEnrollmentStatusRequest
} from '../types/jobGuarantee';

export const jobGuaranteeApi = {
  searchCandidates: async (
    search?: string,
    courseId?: number,
    batchId?: number
  ): Promise<JobGuaranteeCandidateDto[]> => {
    const response = await client.get('/job-guarantee/candidates', {
      params: { search, courseId, batchId }
    });
    return response.data.data;
  },

  getActiveEnrollments: async (
    courseId?: number,
    batchId?: number,
    search?: string
  ): Promise<JobGuaranteeEnrollmentDto[]> => {
    const response = await client.get('/job-guarantee/students', {
      params: { courseId, batchId, search }
    });
    return response.data.data;
  },

  getEnrollments: async (params?: {
    courseId?: number;
    batchId?: number;
    search?: string;
    status?: JobGuaranteeStatus;
    page?: number;
    size?: number;
    sortBy?: string;
    sortDir?: string;
  }) => {
    const response = await client.get('/job-guarantee/enrollments', { params });
    return response.data.data;
  },

  enrollStudents: async (
    payload: EnrollStudentsRequest
  ): Promise<JobGuaranteeEnrollmentDto[]> => {
    const response = await client.post('/job-guarantee/enrollments', payload);
    return response.data.data;
  },

  updateEnrollmentStatus: async (
    id: number,
    payload: UpdateEnrollmentStatusRequest
  ): Promise<JobGuaranteeEnrollmentDto> => {
    const response = await client.put(`/job-guarantee/enrollments/${id}/status`, payload);
    return response.data.data;
  },

  getStudentEnrollments: async (
    studentId: number
  ): Promise<JobGuaranteeEnrollmentDto[]> => {
    const response = await client.get(`/job-guarantee/student/${studentId}`);
    return response.data.data;
  }
};
