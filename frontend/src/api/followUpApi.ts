import client from './client';
import {
  CreateFollowUpPayload,
  CreateNotePayload,
  FollowUpStatus,
  FollowUpSummary,
  StudentFollowUp,
  StudentNote,
  UpdateFollowUpStatusPayload,
} from '../types/followup';

interface GetFollowUpsParams {
  status?: FollowUpStatus;
  assignedToId?: number;
  studentId?: number;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export const followUpApi = {
  // Student Notes
  getStudentNotes: async (studentId: number): Promise<StudentNote[]> => {
    const response = await client.get(`/students/${studentId}/notes`);
    return response.data.data;
  },

  createNote: async (studentId: number, payload: CreateNotePayload): Promise<StudentNote> => {
    const response = await client.post(`/students/${studentId}/notes`, payload);
    return response.data.data;
  },

  // Student Follow-ups
  getStudentFollowUps: async (studentId: number): Promise<StudentFollowUp[]> => {
    const response = await client.get(`/students/${studentId}/follow-ups`);
    return response.data.data;
  },

  createFollowUp: async (studentId: number, payload: CreateFollowUpPayload): Promise<StudentFollowUp> => {
    const response = await client.post(`/students/${studentId}/follow-ups`, payload);
    return response.data.data;
  },

  updateFollowUpStatus: async (followUpId: number, payload: UpdateFollowUpStatusPayload): Promise<StudentFollowUp> => {
    const response = await client.put(`/follow-ups/${followUpId}/status`, payload);
    return response.data.data;
  },

  // Dashboard / Paged Follow-ups
  getFollowUps: async (params?: GetFollowUpsParams) => {
    const response = await client.get('/follow-ups', { params });
    return response.data;
  },

  getFollowUpSummary: async (): Promise<FollowUpSummary> => {
    const response = await client.get('/follow-ups/summary');
    return response.data.data;
  },
};
