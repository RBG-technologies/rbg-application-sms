export type StudentStatus = 'ACTIVE' | 'INACTIVE' | 'COMPLETED' | 'DROPPED' | 'PLACED';
export type Gender = 'MALE' | 'FEMALE' | 'OTHER';
export type ExperienceType = 'FRESHER' | 'EXPERIENCED';

export interface Student {
  id: number;
  studentCode: string;
  fullName: string;
  phone: string;
  email: string;
  dateOfBirth?: string;
  gender: Gender;
  address?: string;
  emergencyContact?: string;
  qualification: string;
  stream?: string;
  passedOutYear?: number;
  collegeName?: string;
  experienceType: ExperienceType;
  jobGuarantee: boolean;
  batchId: number;
  batchNumber: number;
  batchName: string;
  courseId: number;
  courseName: string;
  courseFee?: number;
  status: StudentStatus;
  photoPath?: string;
  portalAccountCreated?: boolean;
  portalUsername?: string;
  generatedPassword?: string;
  mustChangePassword?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateStudentPayload {
  fullName: string;
  phone: string;
  email: string;
  dateOfBirth?: string;
  gender: Gender;
  address?: string;
  emergencyContact?: string;
  qualification: string;
  stream?: string;
  passedOutYear?: number;
  collegeName?: string;
  experienceType: ExperienceType;
  jobGuarantee: boolean;
  batchId: number;
  photoPath?: string;
  createPortalAccount?: boolean;
  portalPassword?: string;
}

export interface UpdateStudentPayload {
  fullName: string;
  phone: string;
  email: string;
  dateOfBirth?: string;
  gender: Gender;
  address?: string;
  emergencyContact?: string;
  qualification: string;
  stream?: string;
  passedOutYear?: number;
  collegeName?: string;
  experienceType?: ExperienceType;
  jobGuarantee?: boolean;
  batchId?: number;
  status?: StudentStatus;
  photoPath?: string;
}

export interface ProfileCompleteness {
  studentId: number;
  score: number;
  completedFields: string[];
  missingFields: string[];
  statusLevel: 'EXCELLENT' | 'GOOD' | 'INCOMPLETE';
}

export interface DuplicateMatch {
  id: number;
  studentCode: string;
  fullName: string;
  phone: string;
  email: string;
  batchNumber: number;
  matchField: string;
}

export interface DuplicateCheckResult {
  duplicateFound: boolean;
  matches: DuplicateMatch[];
}

export interface StudentTimelineEvent {
  id: string;
  eventType: string;
  title: string;
  description: string;
  status: string;
  timestamp: string;
  iconType: string;
  badgeColor: string;
}

export interface ImportRowPreview {
  rowNumber: number;
  fullName: string;
  phone: string;
  email: string;
  courseName: string;
  batchNumber: number;
  qualification: string;
  experienceType: string;
  jobGuarantee: boolean;
  isValid: boolean;
  isDuplicate: boolean;
  errors: string[];
}

export interface StudentImportPreview {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  rows: ImportRowPreview[];
}

export interface StudentImportResult {
  totalAttempted: number;
  successfullyImported: number;
  skippedCount: number;
  generatedStudentCodes: string[];
  errorMessages: string[];
}
