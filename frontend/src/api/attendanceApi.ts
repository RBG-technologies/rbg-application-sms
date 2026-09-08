import client from './client';
import {
  AttendanceRecordDto,
  AttendanceSummaryDto,
  BulkAttendanceRequest,
  DayStatusDto,
  MonthlyAttendanceMatrixDto,
  ProgramType
} from '../types/attendance';

export const attendanceApi = {
  getBatchAttendance: async (
    batchId: number,
    date: string,
    programType: ProgramType = 'MAIN_COURSE'
  ): Promise<AttendanceRecordDto[]> => {
    const response = await client.get(`/attendance/batch/${batchId}`, {
      params: { date, programType }
    });
    return response.data.data;
  },

  getJobGuaranteeAttendance: async (
    date: string,
    courseId?: number,
    batchId?: number,
    search?: string
  ): Promise<AttendanceRecordDto[]> => {
    const response = await client.get('/attendance/job-guarantee', {
      params: { date, courseId, batchId, search }
    });
    return response.data.data;
  },

  saveBulkAttendance: async (
    payload: BulkAttendanceRequest
  ): Promise<AttendanceRecordDto[]> => {
    const response = await client.post('/attendance/bulk', payload);
    return response.data.data;
  },

  getStudentAttendanceSummary: async (
    studentId: number,
    programType?: ProgramType,
    startDate?: string,
    endDate?: string
  ): Promise<AttendanceSummaryDto> => {
    const response = await client.get(`/attendance/student/${studentId}/summary`, {
      params: { programType, startDate, endDate }
    });
    return response.data.data;
  },

  getStudentAttendanceHistory: async (
    studentId: number,
    programType?: ProgramType,
    startDate?: string,
    endDate?: string
  ): Promise<AttendanceRecordDto[]> => {
    const response = await client.get(`/attendance/student/${studentId}/history`, {
      params: { programType, startDate, endDate }
    });
    return response.data.data;
  },

  getBatchAttendanceSummary: async (
    batchId: number,
    programType: ProgramType = 'MAIN_COURSE',
    startDate?: string,
    endDate?: string
  ): Promise<AttendanceSummaryDto> => {
    const response = await client.get(`/attendance/batch/${batchId}/summary`, {
      params: { programType, startDate, endDate }
    });
    return response.data.data;
  },

  getDayStatus: async (
    date: string,
    programType: ProgramType = 'MAIN_COURSE'
  ): Promise<DayStatusDto> => {
    const response = await client.get('/attendance/day-status', {
      params: { date, programType }
    });
    return response.data.data;
  },

  getMonthlyMatrix: async (
    year: number,
    month: number,
    programType: ProgramType = 'MAIN_COURSE',
    batchId?: number,
    courseId?: number
  ): Promise<MonthlyAttendanceMatrixDto> => {
    const response = await client.get('/attendance/monthly-matrix', {
      params: { year, month, programType, batchId, courseId }
    });
    return response.data.data;
  }
};
