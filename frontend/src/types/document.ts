export type DocumentType =
  | 'AADHAAR_ID'
  | 'EDUCATION_CERTIFICATE'
  | 'RESUME'
  | 'PHOTO'
  | 'OFFER_LETTER'
  | 'JOINING_LETTER'
  | 'EXPERIENCE_CERTIFICATE'
  | 'CERTIFICATE'
  | 'OTHER';

export interface StudentDocument {
  id: number;
  studentId: number;
  studentName: string;
  studentCode: string;
  documentType: DocumentType;
  documentTitle: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  version: number;
  status: 'ACTIVE' | 'ARCHIVED' | 'DELETED';
  uploadedAt: string;
  uploadedBy?: number;
  uploadedByName?: string;
}

export interface UploadDocumentPayload {
  file: File;
  documentType: DocumentType;
  documentTitle?: string;
}
