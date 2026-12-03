import apiClient from './client';
import { AuditLog, AuditLogFilter, AuditLogPageResponse } from '../types/audit';

export const auditApi = {
  getAuditLogs: async (filter?: AuditLogFilter): Promise<AuditLogPageResponse> => {
    const params = new URLSearchParams();

    if (filter?.userId) params.append('userId', filter.userId.toString());
    if (filter?.action) params.append('action', filter.action);
    if (filter?.entityName) params.append('entityName', filter.entityName);
    if (filter?.status) params.append('status', filter.status);
    if (filter?.search) params.append('search', filter.search.trim());
    if (filter?.fromDate) params.append('fromDate', filter.fromDate);
    if (filter?.toDate) params.append('toDate', filter.toDate);

    if (filter?.page !== undefined) params.append('page', filter.page.toString());
    if (filter?.size !== undefined) params.append('size', filter.size.toString());
    if (filter?.sortBy) params.append('sortBy', filter.sortBy);
    if (filter?.sortDir) params.append('sortDir', filter.sortDir);

    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await apiClient.get<{ success: boolean; data: AuditLogPageResponse }>(
      `/audit-logs${query}`
    );
    return res.data.data;
  },

  getAuditLogById: async (id: number): Promise<AuditLog> => {
    const res = await apiClient.get<{ success: boolean; data: AuditLog }>(`/audit-logs/${id}`);
    return res.data.data;
  },

  getDistinctActions: async (): Promise<string[]> => {
    const res = await apiClient.get<{ success: boolean; data: string[] }>('/audit-logs/actions');
    return res.data.data;
  },

  getDistinctEntities: async (): Promise<string[]> => {
    const res = await apiClient.get<{ success: boolean; data: string[] }>('/audit-logs/entities');
    return res.data.data;
  },
};

export default auditApi;
