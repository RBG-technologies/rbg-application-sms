import apiClient from './client';
import {
  BulkEligibilityFilter,
  EligibilityContext,
  EligibilityPageResponse,
  EligibilitySummary,
  StudentEligibility,
} from '../types/eligibility';

export const eligibilityApi = {
  getStudentEligibility: async (
    studentId: number,
    context?: EligibilityContext
  ): Promise<StudentEligibility> => {
    const params = new URLSearchParams();
    if (context) params.append('context', context);
    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await apiClient.get<{ success: boolean; data: StudentEligibility }>(
      `/eligibility/student/${studentId}${query}`
    );
    return res.data.data;
  },

  getBulkEligibility: async (
    filter?: BulkEligibilityFilter
  ): Promise<EligibilityPageResponse> => {
    const params = new URLSearchParams();
    if (filter?.courseId) params.append('courseId', filter.courseId.toString());
    if (filter?.batchId) params.append('batchId', filter.batchId.toString());
    if (filter?.context) params.append('context', filter.context);
    if (filter?.overallStatus) params.append('overallStatus', filter.overallStatus);
    if (filter?.studentStatus) params.append('studentStatus', filter.studentStatus);
    if (filter?.search) params.append('search', filter.search.trim());
    if (filter?.page !== undefined) params.append('page', filter.page.toString());
    if (filter?.size !== undefined) params.append('size', filter.size.toString());
    if (filter?.sortBy) params.append('sortBy', filter.sortBy);
    if (filter?.sortDir) params.append('sortDir', filter.sortDir);

    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await apiClient.get<{ success: boolean; data: EligibilityPageResponse }>(
      `/eligibility${query}`
    );
    return res.data.data;
  },

  getEligibilitySummary: async (
    filter?: BulkEligibilityFilter
  ): Promise<EligibilitySummary> => {
    const params = new URLSearchParams();
    if (filter?.courseId) params.append('courseId', filter.courseId.toString());
    if (filter?.batchId) params.append('batchId', filter.batchId.toString());
    if (filter?.context) params.append('context', filter.context);

    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await apiClient.get<{ success: boolean; data: EligibilitySummary }>(
      `/eligibility/summary${query}`
    );
    return res.data.data;
  },

  exportEligibilityExcel: async (filter?: BulkEligibilityFilter): Promise<void> => {
    const params = new URLSearchParams();
    if (filter?.courseId) params.append('courseId', filter.courseId.toString());
    if (filter?.batchId) params.append('batchId', filter.batchId.toString());
    if (filter?.context) params.append('context', filter.context);
    if (filter?.overallStatus) params.append('overallStatus', filter.overallStatus);
    if (filter?.studentStatus) params.append('studentStatus', filter.studentStatus);
    if (filter?.search) params.append('search', filter.search.trim());

    const query = params.toString() ? `?${params.toString()}` : '';
    const response = await apiClient.get(`/eligibility/export${query}`, {
      responseType: 'blob',
    });

    let filename = `RBG_Eligibility_Report_${new Date().toISOString().split('T')[0]}.xlsx`;
    const disposition = response.headers['content-disposition'];
    if (disposition && disposition.indexOf('filename=') !== -1) {
      const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
      const matches = filenameRegex.exec(disposition);
      if (matches != null && matches[1]) {
        filename = matches[1].replace(/['"]/g, '');
      }
    }

    const blob = new Blob([response.data], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(downloadUrl);
  },
};

export default eligibilityApi;
