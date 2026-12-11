import client from './client';
import {
  CreateStudentPayload,
  DuplicateCheckResult,
  ProfileCompleteness,
  Student,
  StudentImportPreview,
  StudentImportResult,
  StudentStatus,
  StudentTimelineEvent,
  UpdateStudentPayload,
} from '../types/student';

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

  // Phase 20: Completeness, Duplicate Check, Timeline
  getProfileCompleteness: async (id: number): Promise<ProfileCompleteness> => {
    const response = await client.get(`/students/${id}/completeness`);
    return response.data.data;
  },

  checkDuplicate: async (phone?: string, email?: string, excludeStudentId?: number): Promise<DuplicateCheckResult> => {
    const response = await client.post('/students/check-duplicate', {
      phone,
      email,
      excludeStudentId,
    });
    return response.data.data;
  },

  getStudentTimeline: async (id: number): Promise<StudentTimelineEvent[]> => {
    const response = await client.get(`/students/${id}/timeline`);
    return response.data.data;
  },

  // Phase 20: Bulk Import
  downloadImportTemplate: async (): Promise<void> => {
    const response = await client.get('/students/import/template', {
      responseType: 'blob',
    });
    const blob = new Blob([response.data], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.setAttribute('download', 'Student_Import_Template.xlsx');
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(downloadUrl);
  },

  previewImport: async (file: File): Promise<StudentImportPreview> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await client.post('/students/import/preview', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data.data;
  },

  executeImport: async (file: File): Promise<StudentImportResult> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await client.post('/students/import/execute', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data.data;
  },

  resetPortalCredentials: async (id: number): Promise<Student> => {
    const response = await client.post(`/students/${id}/portal-credentials`);
    return response.data.data;
  },
};
