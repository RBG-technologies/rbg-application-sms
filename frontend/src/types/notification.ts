export type NotificationType =
  | 'FEE_REMINDER'
  | 'LOW_ATTENDANCE'
  | 'EXAM_REMINDER'
  | 'RESULT_PUBLISHED'
  | 'GENERAL_ANNOUNCEMENT'
  | 'PAYMENT_RECEIVED'
  | 'EXAM_PUBLISHED';

export type NotificationPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

export type AnnouncementTarget = 'ALL' | 'COURSE' | 'BATCH' | 'ROLE';

export type AnnouncementStatus = 'DRAFT' | 'PUBLISHED' | 'EXPIRED' | 'CANCELLED';

export interface Notification {
  id: number;
  recipientUserId: number;
  recipientName?: string;
  studentId?: number;
  studentName?: string;
  studentCode?: string;
  type: NotificationType;
  title: string;
  message: string;
  priority: NotificationPriority;
  isRead: boolean;
  actionUrl?: string;
  createdAt: string;
  readAt?: string;
}

export interface UnreadCount {
  unreadCount: number;
}

export interface FeeReminder {
  studentFeeId: number;
  studentId: number;
  studentCode: string;
  studentName: string;
  courseName: string;
  batchName: string;
  totalPayable: number;
  paidAmount: number;
  balanceAmount: number;
  feeStatus: string;
  dueDate?: string;
  daysOverdue: number;
  lastReminderSentAt?: string;
}

export interface LowAttendanceAlert {
  studentId: number;
  studentCode: string;
  studentName: string;
  courseName: string;
  batchName: string;
  attendancePercentage: number;
  minimumRequired: number;
  totalPresent: number;
  totalAbsent: number;
  lastAlertSentAt?: string;
}

export interface Announcement {
  id: number;
  title: string;
  message: string;
  priority: NotificationPriority;
  target?: AnnouncementTarget;
  targetAudience?: AnnouncementTarget;
  targetId?: number;
  targetCourseId?: number;
  targetCourseName?: string;
  targetBatchId?: number;
  targetBatchName?: string;
  targetRole?: string;
  status: AnnouncementStatus;
  startDate?: string;
  expiryDate?: string;
  createdByName?: string;
  createdByUsername?: string;
  createdAt: string;
  publishedAt?: string;
}

export interface CreateAnnouncementRequest {
  title: string;
  message: string;
  priority: NotificationPriority;
  target?: AnnouncementTarget;
  targetAudience?: AnnouncementTarget;
  targetId?: number;
  targetCourseId?: number;
  targetBatchId?: number;
  targetRole?: string;
  startDate?: string;
  expiryDate?: string;
  publishImmediately?: boolean;
}

export interface UpdateAnnouncementRequest {
  title: string;
  message: string;
  priority: NotificationPriority;
  target?: AnnouncementTarget;
  targetAudience?: AnnouncementTarget;
  targetId?: number;
  targetCourseId?: number;
  targetBatchId?: number;
  targetRole?: string;
  startDate?: string;
  expiryDate?: string;
}
