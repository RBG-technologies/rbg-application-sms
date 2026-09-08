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
