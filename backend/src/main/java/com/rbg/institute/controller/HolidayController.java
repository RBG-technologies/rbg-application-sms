package com.rbg.institute.controller;

import com.rbg.institute.dto.ApiResponse;
import com.rbg.institute.dto.holiday.CreateHolidayRequest;
import com.rbg.institute.dto.holiday.HolidayDto;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.HolidayService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/holidays")
@RequiredArgsConstructor
public class HolidayController {

    private final HolidayService holidayService;

    @GetMapping
    @PreAuthorize("hasAuthority('ATTENDANCE_VIEW')")
    public ResponseEntity<ApiResponse<List<HolidayDto>>> getHolidays(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        List<HolidayDto> list;
        if (startDate != null && endDate != null) {
            list = holidayService.getHolidaysBetween(startDate, endDate);
        } else {
            list = holidayService.getAllHolidays();
        }
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('ATTENDANCE_CREATE')")
    public ResponseEntity<ApiResponse<HolidayDto>> createHoliday(
            @Valid @RequestBody CreateHolidayRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        HolidayDto created = holidayService.createHoliday(request, userDetails.getId());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Holiday created successfully", created));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ATTENDANCE_DELETE')")
    public ResponseEntity<ApiResponse<Void>> deleteHoliday(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        holidayService.deleteHoliday(id, userDetails.getId());
        return ResponseEntity.ok(ApiResponse.success("Holiday deleted successfully", null));
    }
}
