import client from './client';
import { CreateStudentPayload, Student, StudentStatus, UpdateStudentPayload } from '../types/student';

interface GetStudentsParams {
  search?: string;
  batchId?: number;
  courseId?: number;
  status?: StudentStatus;
  jobGuarantee?: boolean;
  passedOutYear?: number;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export const studentApi = {
  getStudents: async (params?: GetStudentsParams) => {
    const response = await client.get('/students', { params });
    return response.data;
  },

  getStudentById: async (id: number): Promise<Student> => {
    const response = await client.get(`/students/${id}`);
    return response.data.data;
  },

  getStudentByCode: async (studentCode: string): Promise<Student> => {
    const response = await client.get(`/students/code/${studentCode}`);
    return response.data.data;
  },

  createStudent: async (payload: CreateStudentPayload): Promise<Student> => {
    const response = await client.post('/students', payload);
    return response.data.data;
  },

  updateStudent: async (id: number, payload: UpdateStudentPayload): Promise<Student> => {
    const response = await client.put(`/students/${id}`, payload);
    return response.data.data;
  },

  updateStudentStatus: async (id: number, status: StudentStatus): Promise<Student> => {
    const response = await client.patch(`/students/${id}/status`, { status });
    return response.data.data;
  },
};
