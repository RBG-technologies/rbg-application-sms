import client from './client';
import {
  PaymentItem,
  PaymentReceipt,
  RecordPaymentRequest,
  VoidPaymentRequest,
  PaymentMethod,
  PaymentStatus,
} from '../types/fee';

export interface PaymentSearchParams {
  search?: string;
  studentId?: number;
  studentFeeId?: number;
  paymentMethod?: PaymentMethod;
  status?: PaymentStatus;
  startDate?: string;
  endDate?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export const paymentApi = {
  getPayments: async (params?: PaymentSearchParams) => {
    const response = await client.get('/payments', { params });
    return response.data;
  },

  getPaymentById: async (id: number): Promise<PaymentItem> => {
    const response = await client.get(`/payments/${id}`);
    return response.data.data;
  },

  recordPayment: async (payload: RecordPaymentRequest): Promise<PaymentReceipt> => {
    const response = await client.post('/payments', payload);
    return response.data.data;
  },

  voidPayment: async (id: number, payload: VoidPaymentRequest): Promise<PaymentItem> => {
    const response = await client.post(`/payments/${id}/void`, payload);
    return response.data.data;
  },

  getReceipt: async (id: number): Promise<PaymentReceipt> => {
    const response = await client.get(`/payments/${id}/receipt`);
    return response.data.data;
  },

  getMyPayments: async (): Promise<PaymentItem[]> => {
    const response = await client.get('/student/fees/my-payments');
    return response.data.data;
  },
};

export default paymentApi;
