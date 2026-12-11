package com.rbg.institute.dto.material;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MaterialCategoryDto {
    private Long id;
    private String name;
    private String description;
    private String colorHex;
    private Boolean isActive;
}

