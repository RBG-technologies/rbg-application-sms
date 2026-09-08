import client from './client';
import {
  AttemptEvaluationDetails,
  CreateOnlineExamRequest,
  EvaluateDescriptiveRequest,
  ExamResultsSummary,
  OnlineExam,
  OnlineExamStatus,
  OnlineExamType,
  UpdateOnlineExamRequest,
} from '../types/exam';

export interface GetExamsParams {
  search?: string;
  courseId?: number;
  batchId?: number;
  examType?: OnlineExamType;
  status?: OnlineExamStatus;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export const onlineExamApi = {
  getExams: async (params?: GetExamsParams) => {
    const response = await client.get('/online-exams', { params });
    return response.data;
  },

  getExamById: async (id: number): Promise<OnlineExam> => {
    const response = await client.get(`/online-exams/${id}`);
    return response.data.data;
  },

  createExam: async (payload: CreateOnlineExamRequest): Promise<OnlineExam> => {
    const response = await client.post('/online-exams', payload);
    return response.data.data;
  },

  updateExam: async (id: number, payload: UpdateOnlineExamRequest): Promise<OnlineExam> => {
    const response = await client.put(`/online-exams/${id}`, payload);
    return response.data.data;
  },

  selectQuestions: async (id: number, questionIds: number[]): Promise<OnlineExam> => {
    const response = await client.post(`/online-exams/${id}/questions`, { questionIds });
    return response.data.data;
  },

  publishExam: async (id: number): Promise<OnlineExam> => {
    const response = await client.post(`/online-exams/${id}/publish`);
    return response.data.data;
  },

  closeExam: async (id: number): Promise<OnlineExam> => {
    const response = await client.post(`/online-exams/${id}/close`);
    return response.data.data;
  },

  cancelExam: async (id: number): Promise<OnlineExam> => {
    const response = await client.post(`/online-exams/${id}/cancel`);
    return response.data.data;
  },

  getExamPreview: async (id: number): Promise<OnlineExam> => {
    const response = await client.get(`/online-exams/${id}/preview`);
    return response.data.data;
  },

  getExamMonitoring: async (id: number) => {
    const response = await client.get(`/online-exams/${id}/monitoring`);
    return response.data.data;
  },

  getExamResults: async (id: number): Promise<ExamResultsSummary> => {
    const response = await client.get(`/online-exams/${id}/results`);
    return response.data.data;
  },

  getAttemptEvaluation: async (attemptId: number): Promise<AttemptEvaluationDetails> => {
    const response = await client.get(`/online-exams/attempts/${attemptId}/evaluation`);
    return response.data.data;
  },

  evaluateDescriptive: async (payload: EvaluateDescriptiveRequest): Promise<AttemptEvaluationDetails> => {
    const response = await client.post('/online-exams/evaluate', payload);
    return response.data.data;
  },

  publishResults: async (id: number): Promise<void> => {
    await client.post(`/online-exams/${id}/publish-results`);
  },
};
