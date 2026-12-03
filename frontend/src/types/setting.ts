export interface SystemSetting {
  id: number;
  settingKey: string;
  settingValue: string;
  description: string;
  category: string;
  dataType: 'STRING' | 'INTEGER' | 'DECIMAL' | 'BOOLEAN';
  isEditable: boolean;
  updatedAt: string;
  updatedBy: number | null;
  updatedByUsername: string | null;
}

export interface UpdateSettingRequest {
  settingValue: string;
}

export type GroupedSettings = Record<string, SystemSetting[]>;
