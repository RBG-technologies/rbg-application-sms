export type MaterialType = 'PDF' | 'DOCUMENT' | 'PRESENTATION' | 'SPREADSHEET' | 'IMAGE' | 'VIDEO';

export type MaterialAccessScope = 'BATCH' | 'STUDENT' | 'ALL_COURSE';
export type MaterialPermissionType = 'GRANT' | 'REVOKE';
export type SupportTicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
export type SupportTicketCategory = 'DOUBT' | 'MATERIAL' | 'ATTENDANCE' | 'EXAM' | 'FEE' | 'TECHNICAL' | 'OTHER';

export interface MaterialCategory {
  id: number;
  name: string;
  description?: string;
  colorHex: string;
  isActive: boolean;
}

export interface CourseMaterial {
  id: number;
  title: string;
  description?: string;
  categoryId?: number;
  categoryName?: string;
  categoryColor?: string;
  courseId: number;
  courseName: string;
  batchId?: number;
  batchNumber?: number;
  batchName?: string;
  subject?: string;
  topic?: string;
  materialType: MaterialType;
  fileName: string;
  mimeType: string;
  fileSize: number;
  version: number;
  isPublished: boolean;
  isEnabled: boolean;
  availableFrom?: string;
  availableUntil?: string;
  viewCount?: number;
  uniqueViewers?: number;
  accessSummary?: string;
  isNew?: boolean;
  bookmarked?: boolean;
  completed?: boolean;
  lastViewedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface MaterialAccessRule {
  id: number;
  materialId: number;
  accessScope: MaterialAccessScope;
  batchId?: number;
  batchNumber?: number;
  batchName?: string;
  studentId?: number;
  studentCode?: string;
  studentName?: string;
  permissionType: MaterialPermissionType;
  isActive: boolean;
  availableFrom?: string;
  availableUntil?: string;
  notes?: string;
  createdAt: string;
}

export interface MaterialViewLog {
  id: number;
  materialId: number;
  materialTitle: string;
  userId: number;
  username: string;
  studentId?: number;
  studentCode?: string;
  studentName?: string;
  viewedAt: string;
  completed: boolean;
  accessSource: string;
  ipAddress?: string;
}

export interface MaterialViewSession {
  materialId: number;
  title: string;
  materialType: MaterialType;
  mimeType: string;
  viewerMode: 'PDF' | 'IMAGE' | 'VIDEO' | 'OFFICE_PREVIEW';
  streamToken: string;
  streamPath: string;
  expiresInSeconds: number;
  allowDownload: boolean;
}

export interface MaterialDocumentPreview {
  materialId: number;
  title: string;
  fileName: string;
  format: string;
  paragraphs?: string[];
  slides?: Array<{ slideNumber: number; title: string; lines: string[] }>;
  sheets?: Array<{ sheetName: string; rows: string[][] }>;
  notice?: string;
}

export interface ClassSession {
  id: number;
  courseId: number;
  courseName: string;
  batchId: number;
  batchNumber: number;
  batchName: string;
  topic: string;
  description?: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  trainerName?: string;
  meetingUrl?: string;
  status: string;
}

export interface AssignmentPortalItem {
  id: number;
  assignmentName: string;
  description?: string;
  courseId: number;
  courseName: string;
  batchId: number;
  batchNumber: number;
  batchName: string;
  assignedDate: string;
  dueDate: string;
  maxMarks: number;
  allowSubmission: boolean;
  isPublished: boolean;
  submissionId?: number;
  submissionStatus?: 'PENDING' | 'SUBMITTED' | 'EVALUATED' | 'LATE';
  submissionDate?: string;
  submissionText?: string;
  submissionUrl?: string;
  marks?: number;
  feedback?: string;
  totalSubmissions?: number;
}

export interface AssignmentSubmissionRow {
  submissionId: number;
  assignmentId: number;
  studentId: number;
  studentCode: string;
  studentName: string;
  status: string;
  submissionDate?: string;
  submissionText?: string;
  submissionUrl?: string;
  marks?: number;
  feedback?: string;
}

export interface SupportTicketReply {
  id: number;
  responderUserId: number;
  responderName: string;
  responderRole: string;
  message: string;
  createdAt: string;
}

export interface SupportTicket {
  id: number;
  ticketNumber: string;
  studentId: number;
  studentCode: string;
  studentName: string;
  category: SupportTicketCategory;
  subject: string;
  description: string;
  relatedMaterialId?: number;
  relatedMaterialTitle?: string;
  status: SupportTicketStatus;
  priority: string;
  createdAt: string;
  updatedAt?: string;
  resolvedAt?: string;
  replies: SupportTicketReply[];
}

export interface StudentDashboardOverview {
  studentId: number;
  studentCode: string;
  studentName: string;
  email: string;
  courseId?: number;
  courseName?: string;
  batchId?: number;
  batchNumber?: number;
  batchName?: string;
  batchTiming?: string;
  trainerName?: string;
  previewMode?: boolean;
  previewStudents?: Array<{
    studentId: number;
    studentCode: string;
    fullName: string;
    courseName?: string;
    batchNumber?: number;
    batchName?: string;
  }>;
  attendancePercentage: number;
  presentDays: number;
  totalAttendanceDays: number;
  courseProgressPercentage: number;
  completedTopicsCount: number;
  pendingTopicsCount: number;
  totalAssignedMaterials: number;
  upcomingExamsCount: number;
  pendingAssignmentsCount: number;
  overallExamAveragePercent: number;
  completedTopics: string[];
  pendingTopics: string[];
  recentMaterials: CourseMaterial[];
  recentlyViewedMaterials: CourseMaterial[];
  upcomingClasses: ClassSession[];
  upcomingExams: Array<{
    examId: number;
    examName: string;
    examType?: string;
    durationMinutes: number;
    startTime?: string;
    attemptStatus: string;
  }>;
  recentAnnouncements: Array<{
    id: number;
    title: string;
    message: string;
    priority: string;
    createdAt: string;
  }>;
  examPerformanceTrends: Array<{
    attemptId: number;
    examId: number;
    examName: string;
    examType?: string;
    marksObtained: number;
    totalMarks: number;
    percentage: number;
    result: string;
    submittedAt?: string;
  }>;
}

