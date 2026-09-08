import client from './client';
import { Course, CreateCoursePayload, UpdateCoursePayload } from '../types/course';
import { Batch } from '../types/batch';

interface GetCoursesParams {
  search?: string;
  active?: boolean;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export const courseApi = {
  getCourses: async (params?: GetCoursesParams) => {
    const response = await client.get('/courses', { params });
    return response.data;
  },

  getActiveCourses: async (): Promise<Course[]> => {
    const response = await client.get('/courses/active');
    return response.data.data;
  },

  getCourseById: async (id: number): Promise<Course> => {
    const response = await client.get(`/courses/${id}`);
    return response.data.data;
  },

  getBatchesByCourseId: async (id: number): Promise<Batch[]> => {
    const response = await client.get(`/courses/${id}/batches`);
    return response.data.data;
  },

  createCourse: async (payload: CreateCoursePayload): Promise<Course> => {
    const response = await client.post('/courses', payload);
    return response.data.data;
  },

  updateCourse: async (id: number, payload: UpdateCoursePayload): Promise<Course> => {
    const response = await client.put(`/courses/${id}`, payload);
    return response.data.data;
  },

  updateCourseStatus: async (id: number, active: boolean): Promise<Course> => {
    const response = await client.patch(`/courses/${id}/status`, { active });
    return response.data.data;
  },
};
