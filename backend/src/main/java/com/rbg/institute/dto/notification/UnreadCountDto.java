package com.rbg.institute.dto.notification;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UnreadCountDto {
    private long count;

    public long getUnreadCount() {
        return count;
    }
}
