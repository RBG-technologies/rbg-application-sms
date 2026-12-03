export interface Certificate {
  id: number;
  studentId: number;
  studentName: string;
  studentCode: string;
  courseId: number;
  courseName: string;
  batchId: number;
  batchNumber: number;
  batchName: string;
  certificateNumber: string;
  issueDate: string;
  status: 'ISSUED' | 'REVOKED';
  isOverride: boolean;
  overrideReason?: string;
  issuedById: number;
  issuedByName: string;
  createdAt: string;
  instituteName: string;
}

export interface CertificateEligibilityCheck {
  studentId: number;
  studentCode: string;
  studentName: string;
  courseName: string;
  batchNumber: number;
  eligible: boolean;
  attendancePercentage: number;
  examAveragePercentage: number;
  feeBalance: number;
  ineligibleReasons: string[];
  hasCertificate: boolean;
  existingCertificate?: Certificate;
}

export interface GenerateCertificatePayload {
  isOverride?: boolean;
  overrideReason?: string;
}
