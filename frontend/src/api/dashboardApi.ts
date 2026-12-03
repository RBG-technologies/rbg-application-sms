import apiClient from './client';
import {
  DashboardFilter,
  DashboardSummary,
  AttendanceAnalytics,
  ExamAnalytics,
  FeeAnalytics,
  RecentActivity,
  ManagementAnalytics,
} from '../types/dashboard';

export const dashboardApi = {
  getSummary: async (filter?: DashboardFilter): Promise<DashboardSummary> => {
    const params = new URLSearchParams();
    if (filter?.courseId) params.append('courseId', filter.courseId.toString());
    if (filter?.batchId) params.append('batchId', filter.batchId.toString());
    if (filter?.studentStatus) params.append('studentStatus', filter.studentStatus);
    if (filter?.jobGuarantee !== undefined) params.append('jobGuarantee', filter.jobGuarantee.toString());
    if (filter?.fromDate) params.append('fromDate', filter.fromDate);
    if (filter?.toDate) params.append('toDate', filter.toDate);

    const res = await apiClient.get<{ success: boolean; data: DashboardSummary }>(
      `/dashboard/summary?${params.toString()}`
    );
    return res.data.data;
  },

  getAttendanceAnalytics: async (filter?: DashboardFilter): Promise<AttendanceAnalytics> => {
    const params = new URLSearchParams();
    if (filter?.courseId) params.append('courseId', filter.courseId.toString());
    if (filter?.batchId) params.append('batchId', filter.batchId.toString());
    if (filter?.fromDate) params.append('fromDate', filter.fromDate);
    if (filter?.toDate) params.append('toDate', filter.toDate);

    const res = await apiClient.get<{ success: boolean; data: AttendanceAnalytics }>(
      `/dashboard/attendance?${params.toString()}`
    );
    return res.data.data;
  },

  getExamAnalytics: async (filter?: DashboardFilter): Promise<ExamAnalytics> => {
    const params = new URLSearchParams();
    if (filter?.courseId) params.append('courseId', filter.courseId.toString());
    if (filter?.batchId) params.append('batchId', filter.batchId.toString());

    const res = await apiClient.get<{ success: boolean; data: ExamAnalytics }>(
      `/dashboard/exams?${params.toString()}`
    );
    return res.data.data;
  },

  getFeeAnalytics: async (filter?: DashboardFilter): Promise<FeeAnalytics> => {
    const params = new URLSearchParams();
    if (filter?.courseId) params.append('courseId', filter.courseId.toString());
    if (filter?.batchId) params.append('batchId', filter.batchId.toString());
    if (filter?.fromDate) params.append('fromDate', filter.fromDate);
    if (filter?.toDate) params.append('toDate', filter.toDate);

    const res = await apiClient.get<{ success: boolean; data: FeeAnalytics }>(
      `/dashboard/fees?${params.toString()}`
    );
    return res.data.data;
  },

  getRecentActivity: async (limit = 15): Promise<RecentActivity[]> => {
    const res = await apiClient.get<{ success: boolean; data: RecentActivity[] }>(
      `/dashboard/recent-activity?limit=${limit}`
    );
    return res.data.data;
  },

  getManagementAnalytics: async (): Promise<ManagementAnalytics> => {
    const res = await apiClient.get<{ success: boolean; data: ManagementAnalytics }>(
      '/management/analytics'
    );
    return res.data.data;
  },
};
