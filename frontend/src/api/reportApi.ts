import apiClient from './client';
import { ReportType, ReportFilter, ReportPageResponse } from '../types/report';

export const reportApi = {
  getReport: async (reportType: ReportType, filter?: ReportFilter): Promise<ReportPageResponse> => {
    const params = new URLSearchParams();

    if (filter?.courseId) params.append('courseId', filter.courseId.toString());
    if (filter?.batchId) params.append('batchId', filter.batchId.toString());
    if (filter?.studentId) params.append('studentId', filter.studentId.toString());
    if (filter?.search) params.append('search', filter.search.trim());

    if (filter?.studentStatus) params.append('studentStatus', filter.studentStatus);
    if (filter?.jobGuarantee !== undefined) params.append('jobGuarantee', filter.jobGuarantee.toString());

    if (filter?.attendanceDate) params.append('attendanceDate', filter.attendanceDate);
    if (filter?.monthYear) params.append('monthYear', filter.monthYear);
    if (filter?.programType) params.append('programType', filter.programType);
    if (filter?.attendanceStatus) params.append('attendanceStatus', filter.attendanceStatus);
    if (filter?.attendanceThreshold !== undefined) params.append('attendanceThreshold', filter.attendanceThreshold.toString());

    if (filter?.examId) params.append('examId', filter.examId.toString());
    if (filter?.examResult) params.append('examResult', filter.examResult);
    if (filter?.examThreshold !== undefined) params.append('examThreshold', filter.examThreshold.toString());

    if (filter?.feeStatus) params.append('feeStatus', filter.feeStatus);
    if (filter?.paymentMethod) params.append('paymentMethod', filter.paymentMethod);

    if (filter?.fromDate) params.append('fromDate', filter.fromDate);
    if (filter?.toDate) params.append('toDate', filter.toDate);

    if (filter?.page !== undefined) params.append('page', filter.page.toString());
    if (filter?.size !== undefined) params.append('size', filter.size.toString());
    if (filter?.sortBy) params.append('sortBy', filter.sortBy);
    if (filter?.sortDirection) params.append('sortDirection', filter.sortDirection);

    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await apiClient.get<{ success: boolean; data: ReportPageResponse }>(
      `/reports/${reportType}${query}`
    );
    return res.data.data;
  },

  exportReportExcel: async (reportType: ReportType, filter?: ReportFilter): Promise<void> => {
    const params = new URLSearchParams();

    if (filter?.courseId) params.append('courseId', filter.courseId.toString());
    if (filter?.batchId) params.append('batchId', filter.batchId.toString());
    if (filter?.studentId) params.append('studentId', filter.studentId.toString());
    if (filter?.search) params.append('search', filter.search.trim());

    if (filter?.studentStatus) params.append('studentStatus', filter.studentStatus);
    if (filter?.jobGuarantee !== undefined) params.append('jobGuarantee', filter.jobGuarantee.toString());

    if (filter?.attendanceDate) params.append('attendanceDate', filter.attendanceDate);
    if (filter?.monthYear) params.append('monthYear', filter.monthYear);
    if (filter?.programType) params.append('programType', filter.programType);
    if (filter?.attendanceStatus) params.append('attendanceStatus', filter.attendanceStatus);
    if (filter?.attendanceThreshold !== undefined) params.append('attendanceThreshold', filter.attendanceThreshold.toString());

    if (filter?.examId) params.append('examId', filter.examId.toString());
    if (filter?.examResult) params.append('examResult', filter.examResult);
    if (filter?.examThreshold !== undefined) params.append('examThreshold', filter.examThreshold.toString());

    if (filter?.feeStatus) params.append('feeStatus', filter.feeStatus);
    if (filter?.paymentMethod) params.append('paymentMethod', filter.paymentMethod);

    if (filter?.fromDate) params.append('fromDate', filter.fromDate);
    if (filter?.toDate) params.append('toDate', filter.toDate);

    const query = params.toString() ? `?${params.toString()}` : '';

    const response = await apiClient.get(`/reports/${reportType}/export${query}`, {
      responseType: 'blob',
    });

    // Determine filename
    let filename = `RBG_${reportType}_${new Date().toISOString().split('T')[0]}.xlsx`;
    const disposition = response.headers['content-disposition'];
    if (disposition && disposition.indexOf('filename=') !== -1) {
      const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
      const matches = filenameRegex.exec(disposition);
      if (matches != null && matches[1]) {
        filename = matches[1].replace(/['"]/g, '');
      }
    }

    // Trigger browser download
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

export default reportApi;
