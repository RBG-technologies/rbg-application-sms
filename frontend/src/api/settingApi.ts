import apiClient from './client';
import { SystemSetting, GroupedSettings, UpdateSettingRequest } from '../types/setting';

export const settingApi = {
  getAllSettings: async (): Promise<SystemSetting[]> => {
    const res = await apiClient.get<{ success: boolean; data: SystemSetting[] }>('/settings');
    return res.data.data;
  },

  getSettingsGrouped: async (): Promise<GroupedSettings> => {
    const res = await apiClient.get<{ success: boolean; data: GroupedSettings }>('/settings/grouped');
    return res.data.data;
  },

  getSettingByKey: async (key: string): Promise<SystemSetting> => {
    const res = await apiClient.get<{ success: boolean; data: SystemSetting }>(`/settings/${key}`);
    return res.data.data;
  },

  updateSetting: async (key: string, settingValue: string): Promise<SystemSetting> => {
    const body: UpdateSettingRequest = { settingValue };
    const res = await apiClient.put<{ success: boolean; message: string; data: SystemSetting }>(
      `/settings/${key}`,
      body
    );
    return res.data.data;
  },

  updateMultipleSettings: async (settingsMap: Record<string, string>): Promise<SystemSetting[]> => {
    const res = await apiClient.put<{ success: boolean; message: string; data: SystemSetting[] }>(
      '/settings',
      settingsMap
    );
    return res.data.data;
  },
};

export default settingApi;
