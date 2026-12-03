package com.rbg.institute.dto.setting;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateSettingRequest {

    @NotBlank(message = "Setting value cannot be blank")
    @Size(max = 255, message = "Setting value must not exceed 255 characters")
    private String settingValue;
}
