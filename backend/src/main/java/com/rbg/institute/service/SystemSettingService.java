package com.rbg.institute.service;

import com.rbg.institute.dto.setting.SystemSettingDto;
import com.rbg.institute.dto.setting.UpdateSettingRequest;

import java.util.List;
import java.util.Map;

public interface SystemSettingService {

    List<SystemSettingDto> getAllSettings();

    Map<String, List<SystemSettingDto>> getSettingsGroupedByCategory();

    SystemSettingDto getSettingByKey(String key);

    SystemSettingDto updateSetting(String key, UpdateSettingRequest request, Long userId, String ipAddress);

    List<SystemSettingDto> updateBatchSettings(Map<String, String> settings, Long userId, String ipAddress);

    double getDoubleSetting(String key, double defaultValue);

    String getStringSetting(String key, String defaultValue);
}
