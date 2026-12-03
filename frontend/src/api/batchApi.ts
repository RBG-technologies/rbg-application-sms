import client from './client';
import { Batch, Batch360, BatchStatus, CreateBatchPayload, UpdateBatchPayload } from '../types/batch';

interface GetBatchesParams {
  courseId?: number;
  status?: BatchStatus;
  batchNumber?: number;
  search?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export const batchApi = {
  getBatches: async (params?: GetBatchesParams) => {
    const response = await client.get('/batches', { params });
    return response.data;
  },

  getBatchById: async (id: number): Promise<Batch> => {
    const response = await client.get(`/batches/${id}`);
    return response.data.data;
  },

  getBatch360: async (id: number): Promise<Batch360> => {
    const response = await client.get(`/batches/${id}/360`);
    return response.data.data;
  },

  createBatch: async (payload: CreateBatchPayload): Promise<Batch> => {
    const response = await client.post('/batches', payload);
    return response.data.data;
  },

  updateBatch: async (id: number, payload: UpdateBatchPayload): Promise<Batch> => {
    const response = await client.put(`/batches/${id}`, payload);
    return response.data.data;
  },

  updateBatchStatus: async (id: number, status: BatchStatus): Promise<Batch> => {
    const response = await client.patch(`/batches/${id}/status`, { status });
    return response.data.data;
  },

  getBatchesByCourse: async (courseId: number): Promise<Batch[]> => {
    const response = await client.get('/batches', { params: { courseId, status: 'ACTIVE', size: 100 } });
    return response.data.data?.content || [];
  },
};
