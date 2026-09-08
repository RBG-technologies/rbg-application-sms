package com.rbg.institute.dto.onlineexam;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SaveAnswerResponseDto {
    private Long questionId;
    private Boolean saved;
    private Long remainingSeconds;
    private LocalDateTime savedAt;
}
