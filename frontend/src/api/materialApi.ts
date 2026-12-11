import apiClient from './client';
import {
  AssignmentPortalItem,
  AssignmentSubmissionRow,
  ClassSession,
  CourseMaterial,
  MaterialAccessRule,
  MaterialCategory,
  MaterialDocumentPreview,
  MaterialType,
  MaterialViewLog,
  MaterialViewSession,
  StudentDashboardOverview,
  SupportTicket,
  SupportTicketCategory,
  SupportTicketStatus,
} from '../types/material';

export interface PagedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export const adminMaterialApi = {
  getCategories: async (): Promise<MaterialCategory[]> => {
    const res = await apiClient.get('/admin/materials/categories');
    return res.data.data || [];
  },

  createCategory: async (payload: { name: string; description?: string; colorHex?: string }): Promise<MaterialCategory> => {
    const res = await apiClient.post('/admin/materials/categories', payload);
    return res.data.data;
  },

  listMaterials: async (params: {
    search?: string;
    courseId?: number | '';
    batchId?: number | '';
    categoryId?: number | '';
    materialType?: MaterialType | '';
    published?: boolean | '';
    subject?: string;
    page?: number;
    size?: number;
  }): Promise<PagedResponse<CourseMaterial>> => {
    const cleaned: Record<string, unknown> = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== '' && v !== undefined && v !== null) cleaned[k] = v;
    });
    const res = await apiClient.get('/admin/materials', { params: cleaned });
    return res.data.data;
  },

  uploadMaterials: async (formData: FormData): Promise<CourseMaterial[]> => {
    const res = await apiClient.post('/admin/materials/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data || [];
  },

  updateMaterial: async (id: number, payload: {
    title: string;
    description?: string;
    categoryId?: number | null;
    courseId: number;
    batchId?: number | null;
    subject?: string;
    topic?: string;
    isPublished?: boolean;
    isEnabled?: boolean;
    availableFrom?: string | null;
    availableUntil?: string | null;
  }): Promise<CourseMaterial> => {
    const res = await apiClient.put(`/admin/materials/${id}`, payload);
    return res.data.data;
  },

  replaceFile: async (id: number, file: File): Promise<CourseMaterial> => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await apiClient.post(`/admin/materials/${id}/replace`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },

  togglePublish: async (id: number, published: boolean): Promise<CourseMaterial> => {
    const res = await apiClient.patch(`/admin/materials/${id}/publish`, null, { params: { published } });
    return res.data.data;
  },

  toggleEnabled: async (id: number, enabled: boolean): Promise<CourseMaterial> => {
    const res = await apiClient.patch(`/admin/materials/${id}/enable`, null, { params: { enabled } });
    return res.data.data;
  },

  deleteMaterial: async (id: number): Promise<void> => {
    await apiClient.delete(`/admin/materials/${id}`);
  },

  getAccessRules: async (id: number): Promise<MaterialAccessRule[]> => {
    const res = await apiClient.get(`/admin/materials/${id}/access`);
    return res.data.data || [];
  },

  assignAccess: async (id: number, payload: {
    allCourse?: boolean;
    batchIds?: number[];
    grantStudentIds?: number[];
    revokeStudentIds?: number[];
    replaceExisting?: boolean;
    isActive?: boolean;
    availableFrom?: string | null;
    availableUntil?: string | null;
    notes?: string;
  }): Promise<MaterialAccessRule[]> => {
    const res = await apiClient.post(`/admin/materials/${id}/access`, payload);
    return res.data.data || [];
  },

  revokeAccessRule: async (ruleId: number): Promise<void> => {
    await apiClient.delete(`/admin/materials/access-rules/${ruleId}`);
  },

  getAccessLogs: async (materialId?: number, page = 0, size = 25): Promise<PagedResponse<MaterialViewLog>> => {
    const res = await apiClient.get('/admin/materials/access-logs', {
      params: { ...(materialId ? { materialId } : {}), page, size },
    });
    return res.data.data;
  },

  downloadOriginal: async (id: number, fileName: string): Promise<void> => {
    const res = await apiClient.get(`/admin/materials/${id}/download`, { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};

export const studentMaterialApi = {
  getCategories: async (): Promise<MaterialCategory[]> => {
    const res = await apiClient.get('/student/materials/categories');
    return res.data.data || [];
  },

  getMaterials: async (params: {
    search?: string;
    categoryId?: number | '';
    materialType?: MaterialType | '';
    subject?: string;
    bookmarkedOnly?: boolean;
    page?: number;
    size?: number;
    studentId?: number;
  }): Promise<PagedResponse<CourseMaterial>> => {
    const cleaned: Record<string, unknown> = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== '' && v !== undefined && v !== null) cleaned[k] = v;
    });
    const res = await apiClient.get('/student/materials', { params: cleaned });
    return res.data.data;
  },

  getRecentlyViewed: async (limit = 8, studentId?: number): Promise<CourseMaterial[]> => {
    const res = await apiClient.get('/student/materials/recently-viewed', {
      params: { limit, ...(studentId ? { studentId } : {}) },
    });
    return res.data.data || [];
  },

  setBookmark: async (id: number, bookmarked: boolean): Promise<void> => {
    await apiClient.post(`/student/materials/${id}/bookmark`, null, { params: { bookmarked } });
  },

  createViewSession: async (id: number): Promise<MaterialViewSession> => {
    const res = await apiClient.post(`/student/materials/${id}/view-session`);
    return res.data.data;
  },

  fetchStreamBlob: async (id: number, streamToken: string): Promise<Blob> => {
    const res = await apiClient.get(`/materials/stream/${id}`, {
      params: { vt: streamToken },
      headers: { 'X-Material-View-Token': streamToken },
      responseType: 'blob',
    });
    return res.data;
  },

  getOfficePreview: async (id: number, streamToken: string): Promise<MaterialDocumentPreview> => {
    const res = await apiClient.get(`/student/materials/${id}/office-preview`, {
      params: { vt: streamToken },
    });
    return res.data.data;
  },
};

export const studentPortalApi = {
  getOverview: async (studentId?: number): Promise<StudentDashboardOverview> => {
    const res = await apiClient.get('/student/portal/overview', {
      params: studentId ? { studentId } : {},
    });
    return res.data.data;
  },

  getUpcomingClasses: async (): Promise<ClassSession[]> => {
    const res = await apiClient.get('/student/portal/classes');
    return res.data.data || [];
  },

  getMyAssignments: async (): Promise<AssignmentPortalItem[]> => {
    const res = await apiClient.get('/student/portal/assignments');
    return res.data.data || [];
  },

  submitAssignment: async (id: number, payload: { submissionText?: string; submissionUrl?: string }): Promise<AssignmentPortalItem> => {
    const res = await apiClient.post(`/student/portal/assignments/${id}/submit`, payload);
    return res.data.data;
  },

  getMyTickets: async (): Promise<SupportTicket[]> => {
    const res = await apiClient.get('/student/portal/support');
    return res.data.data || [];
  },

  createTicket: async (payload: {
    category: SupportTicketCategory;
    subject: string;
    description: string;
    relatedMaterialId?: number | null;
    priority?: string;
  }): Promise<SupportTicket> => {
    const res = await apiClient.post('/student/portal/support', payload);
    return res.data.data;
  },

  replyToMyTicket: async (ticketId: number, message: string): Promise<SupportTicket> => {
    const res = await apiClient.post(`/student/portal/support/${ticketId}/reply`, { message });
    return res.data.data;
  },
};

export const staffPortalApi = {
  listClasses: async (batchId?: number): Promise<ClassSession[]> => {
    const res = await apiClient.get('/staff/portal/classes', { params: batchId ? { batchId } : {} });
    return res.data.data || [];
  },

  createClassSession: async (payload: {
    courseId: number;
    batchId: number;
    topic: string;
    description?: string;
    sessionDate: string;
    startTime: string;
    endTime: string;
    trainerName?: string;
    meetingUrl?: string;
  }): Promise<ClassSession> => {
    const res = await apiClient.post('/staff/portal/classes', payload);
    return res.data.data;
  },

  cancelClassSession: async (sessionId: number): Promise<void> => {
    await apiClient.delete(`/staff/portal/classes/${sessionId}`);
  },

  listAssignments: async (batchId?: number): Promise<AssignmentPortalItem[]> => {
    const res = await apiClient.get('/staff/portal/assignments', { params: batchId ? { batchId } : {} });
    return res.data.data || [];
  },

  createAssignment: async (payload: {
    assignmentName: string;
    description?: string;
    courseId: number;
    batchId: number;
    assignedDate?: string;
    dueDate: string;
    maxMarks?: number;
    allowSubmission?: boolean;
    isPublished?: boolean;
  }): Promise<AssignmentPortalItem> => {
    const res = await apiClient.post('/staff/portal/assignments', payload);
    return res.data.data;
  },

  getSubmissions: async (assignmentId: number): Promise<AssignmentSubmissionRow[]> => {
    const res = await apiClient.get(`/staff/portal/assignments/${assignmentId}/submissions`);
    return res.data.data || [];
  },

  gradeSubmission: async (submissionId: number, marks: number, feedback?: string): Promise<AssignmentSubmissionRow> => {
    const res = await apiClient.post(`/staff/portal/assignments/submissions/${submissionId}/grade`, { marks, feedback });
    return res.data.data;
  },

  listTickets: async (status?: SupportTicketStatus | '', page = 0, size = 20): Promise<PagedResponse<SupportTicket>> => {
    const res = await apiClient.get('/staff/portal/support', {
      params: { ...(status ? { status } : {}), page, size },
    });
    return res.data.data;
  },

  replyToTicket: async (ticketId: number, message: string, updateStatus?: SupportTicketStatus): Promise<SupportTicket> => {
    const res = await apiClient.post(`/staff/portal/support/${ticketId}/reply`, { message, updateStatus });
    return res.data.data;
  },
};

