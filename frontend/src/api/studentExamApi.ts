import client from './client';
import {
  SaveAnswerRequest,
  SaveAnswerResponse,
  StartExamResponse,
  Student360ExamPerformance,
  StudentAvailableExam,
  StudentExamDetailResult,
  SubmitExamResponse,
} from '../types/exam';

export const studentExamApi = {
  getAvailableExams: async (): Promise<StudentAvailableExam[]> => {
    const response = await client.get('/student/exams/available');
    return response.data.data;
  },

  startExam: async (examId: number): Promise<StartExamResponse> => {
    const response = await client.post(`/student/exams/${examId}/start`);
    return response.data.data;
  },

  getAttemptState: async (attemptId: number): Promise<StartExamResponse> => {
    const response = await client.get(`/student/exams/attempts/${attemptId}`);
    return response.data.data;
  },

  saveAnswer: async (attemptId: number, payload: SaveAnswerRequest): Promise<SaveAnswerResponse> => {
    const response = await client.put(`/student/exams/attempts/${attemptId}/answers`, payload);
    return response.data.data;
  },

  submitExam: async (attemptId: number, autoSubmit: boolean = false): Promise<SubmitExamResponse> => {
    const response = await client.post(`/student/exams/attempts/${attemptId}/submit`, null, {
      params: { autoSubmit },
    });
    return response.data.data;
  },

  getResult: async (attemptId: number): Promise<StudentExamDetailResult> => {
    const response = await client.get(`/student/exams/results/${attemptId}`);
    return response.data.data;
  },

  getStudent360ExamPerformance: async (studentId: number): Promise<Student360ExamPerformance> => {
    const response = await client.get(`/students/${studentId}/exam-performance`);
    return response.data.data;
  },
};
