export type FollowUpPurpose =
  | 'COURSE_INQUIRY'
  | 'FEE_FOLLOWUP'
  | 'ATTENDANCE_FOLLOWUP'
  | 'PLACEMENT_FOLLOWUP'
  | 'JOB_GUARANTEE_FOLLOWUP'
  | 'GENERAL_COUNSELLING'
  | 'OTHER';

export type FollowUpStatus = 'PENDING' | 'COMPLETED' | 'CANCELLED';

export type NoteType = 'COUNSELLING' | 'TRAINING' | 'ADMINISTRATIVE' | 'GENERAL';

export interface StudentNote {
  id: number;
  studentId: number;
  note: string;
  noteType: NoteType;
  createdById: number;
  createdByName: string;
  createdAt: string;
}

export interface CreateNotePayload {
  note: string;
  noteType?: NoteType;
}

export interface StudentFollowUp {
  id: number;
  studentId: number;
  studentName: string;
  studentCode: string;
  studentPhone: string;
  assignedToId?: number;
  assignedToName?: string;
  dueDate: string;
  purpose: FollowUpPurpose;
  status: FollowUpStatus;
  notes?: string;
  createdById: number;
  createdByName: string;
  createdAt: string;
  completedAt?: string;
  isOverdue: boolean;
}

export interface CreateFollowUpPayload {
  dueDate: string;
  purpose: FollowUpPurpose;
  assignedToId?: number;
  notes?: string;
}

export interface UpdateFollowUpStatusPayload {
  status: FollowUpStatus;
  resolutionNotes?: string;
}

export interface FollowUpSummary {
  total: number;
  pending: number;
  today: number;
  overdue: number;
  completed: number;
}
