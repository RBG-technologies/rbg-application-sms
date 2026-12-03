import client from './client';
import { StudentDocument, UploadDocumentPayload } from '../types/document';

export const documentApi = {
  getStudentDocuments: async (studentId: number): Promise<StudentDocument[]> => {
    const response = await client.get(`/students/${studentId}/documents`);
    return response.data.data;
  },

  uploadDocument: async (studentId: number, payload: UploadDocumentPayload): Promise<StudentDocument> => {
    const formData = new FormData();
    formData.append('file', payload.file);
    formData.append('documentType', payload.documentType);
    if (payload.documentTitle) {
      formData.append('documentTitle', payload.documentTitle);
    }

    const response = await client.post(`/students/${studentId}/documents/upload`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data.data;
  },

  downloadDocument: async (studentId: number, documentId: number, fileName: string): Promise<void> => {
    const response = await client.get(`/students/${studentId}/documents/${documentId}/download`, {
      responseType: 'blob',
    });

    const blob = new Blob([response.data]);
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(downloadUrl);
  },

  deleteDocument: async (studentId: number, documentId: number): Promise<void> => {
    await client.delete(`/students/${studentId}/documents/${documentId}`);
  },
};
