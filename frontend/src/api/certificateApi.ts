import client from './client';
import { Certificate, CertificateEligibilityCheck, GenerateCertificatePayload } from '../types/certificate';

export const certificateApi = {
  checkEligibility: async (studentId: number): Promise<CertificateEligibilityCheck> => {
    const response = await client.get(`/students/${studentId}/certificate/eligibility`);
    return response.data.data;
  },

  generateCertificate: async (studentId: number, payload?: GenerateCertificatePayload): Promise<Certificate> => {
    const response = await client.post(`/students/${studentId}/certificate/generate`, payload || {});
    return response.data.data;
  },

  getStudentCertificates: async (studentId: number): Promise<Certificate[]> => {
    const response = await client.get(`/students/${studentId}/certificates`);
    return response.data.data;
  },

  getCertificateById: async (certificateId: number): Promise<Certificate> => {
    const response = await client.get(`/certificates/${certificateId}`);
    return response.data.data;
  },

  verifyCertificate: async (certificateNumber: string): Promise<Certificate> => {
    const response = await client.get(`/certificates/verify/${certificateNumber}`);
    return response.data.data;
  },

  getAllCertificates: async (page = 0, size = 20) => {
    const response = await client.get('/certificates', { params: { page, size } });
    return response.data;
  },
};
