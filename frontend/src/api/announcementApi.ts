import client from './client';
import {
  Announcement,
  CreateAnnouncementRequest,
  UpdateAnnouncementRequest
} from '../types/notification';
import { PageResponse } from './notificationApi';

export const announcementApi = {
  getAnnouncements: async (
    page: number = 0,
    size: number = 15
  ): Promise<PageResponse<Announcement>> => {
    const response = await client.get('/announcements', {
      params: { page, size }
    });
    return response.data.data;
  },

  getActiveAnnouncements: async (): Promise<Announcement[]> => {
    const response = await client.get('/announcements/active');
    return response.data.data;
  },

  getAnnouncementById: async (id: number): Promise<Announcement> => {
    const response = await client.get(`/announcements/${id}`);
    return response.data.data;
  },

  createAnnouncement: async (
    request: CreateAnnouncementRequest
  ): Promise<Announcement> => {
    const payload = {
      ...request,
      targetAudience: request.targetAudience || request.target || 'ALL',
    };
    const response = await client.post('/announcements', payload);
    return response.data.data;
  },

  updateAnnouncement: async (
    id: number,
    request: UpdateAnnouncementRequest
  ): Promise<Announcement> => {
    const payload = {
      ...request,
      targetAudience: request.targetAudience || request.target || 'ALL',
    };
    const response = await client.put(`/announcements/${id}`, payload);
    return response.data.data;
  },

  publishAnnouncement: async (id: number): Promise<Announcement> => {
    const response = await client.patch(`/announcements/${id}/publish`);
    return response.data.data;
  },

  deactivateAnnouncement: async (id: number): Promise<Announcement> => {
    const response = await client.patch(`/announcements/${id}/deactivate`);
    return response.data.data;
  },

  deleteAnnouncement: async (id: number): Promise<void> => {
    await client.delete(`/announcements/${id}`);
  }
};
