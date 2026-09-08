import client from './client';
import {
  CreateQuestionRequest,
  Question,
  QuestionDifficulty,
  QuestionStatus,
  QuestionType,
  UpdateQuestionRequest,
} from '../types/exam';

export interface GetQuestionsParams {
  search?: string;
  courseId?: number;
  subject?: string;
  topic?: string;
  questionType?: QuestionType;
  difficulty?: QuestionDifficulty;
  status?: QuestionStatus;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export const questionApi = {
  getQuestions: async (params?: GetQuestionsParams) => {
    const response = await client.get('/questions', { params });
    return response.data;
  },

  getQuestionById: async (id: number): Promise<Question> => {
    const response = await client.get(`/questions/${id}`);
    return response.data.data;
  },

  createQuestion: async (payload: CreateQuestionRequest): Promise<Question> => {
    const response = await client.post('/questions', payload);
    return response.data.data;
  },

  updateQuestion: async (id: number, payload: UpdateQuestionRequest): Promise<Question> => {
    const response = await client.put(`/questions/${id}`, payload);
    return response.data.data;
  },

  deactivateQuestion: async (id: number): Promise<void> => {
    await client.delete(`/questions/${id}`);
  },

  getSubjectsByCourse: async (courseId: number): Promise<string[]> => {
    const response = await client.get(`/questions/courses/${courseId}/subjects`);
    return response.data.data;
  },

  getTopicsByCourseAndSubject: async (courseId: number, subject: string): Promise<string[]> => {
    const response = await client.get(`/questions/courses/${courseId}/subjects/${encodeURIComponent(subject)}/topics`);
    return response.data.data;
  },
};
