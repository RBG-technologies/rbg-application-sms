import client from './client';
import {
  Notification,
  UnreadCount,
  FeeReminder,
  LowAttendanceAlert
} from '../types/notification';

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

export const notificationApi = {
  getUserNotifications: async (
    unreadOnly?: boolean,
    page: number = 0,
    size: number = 20
  ): Promise<PageResponse<Notification>> => {
    const response = await client.get('/notifications', {
      params: { unreadOnly, page, size }
    });
    return response.data.data;
  },

  getUnreadCount: async (): Promise<UnreadCount> => {
    const response = await client.get('/notifications/unread-count');
    return response.data.data;
  },

  getRecentNotifications: async (): Promise<Notification[]> => {
    const response = await client.get('/notifications/recent');
    return response.data.data;
  },

  markAsRead: async (id: number): Promise<Notification> => {
    const response = await client.patch(`/notifications/${id}/read`);
    return response.data.data;
  },

  markAllAsRead: async (): Promise<number> => {
    const response = await client.patch('/notifications/read-all');
    return response.data.data;
  },

  getPendingFeeReminders: async (): Promise<FeeReminder[]> => {
    const response = await client.get('/notifications/fee-reminders');
    return response.data.data;
  },

  sendFeeReminder: async (studentFeeId: number, customMessage?: string): Promise<void> => {
    await client.post('/notifications/fee-reminders/send', {
      studentFeeId,
      customMessage
    });
  },

  getLowAttendanceStudents: async (): Promise<LowAttendanceAlertDtoCandidate[]> => {
    const response = await client.get('/notifications/low-attendance');
    return response.data.data;
  },

  sendLowAttendanceAlert: async (studentId: number, customMessage?: string): Promise<void> => {
    await client.post('/notifications/low-attendance/send', {
      studentId,
      customMessage
    });
  }
};

export type LowAttendanceAlertDtoCandidate = LowAttendanceAlert;
