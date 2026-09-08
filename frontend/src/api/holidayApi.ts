import client from './client';
import { CreateHolidayRequest, HolidayDto } from '../types/holiday';

export const holidayApi = {
  getHolidays: async (startDate?: string, endDate?: string): Promise<HolidayDto[]> => {
    const response = await client.get('/holidays', {
      params: { startDate, endDate }
    });
    return response.data.data;
  },

  createHoliday: async (payload: CreateHolidayRequest): Promise<HolidayDto> => {
    const response = await client.post('/holidays', payload);
    return response.data.data;
  },

  deleteHoliday: async (id: number): Promise<void> => {
    await client.delete(`/holidays/${id}`);
  }
};
