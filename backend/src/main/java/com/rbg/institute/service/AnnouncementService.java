package com.rbg.institute.service;

import com.rbg.institute.dto.notification.AnnouncementDto;
import com.rbg.institute.dto.notification.CreateAnnouncementRequest;
import com.rbg.institute.dto.notification.UpdateAnnouncementRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface AnnouncementService {

    Page<AnnouncementDto> getAnnouncements(Pageable pageable);

    List<AnnouncementDto> getActiveAnnouncementsForCurrentUser(Long userId);

    AnnouncementDto getAnnouncementById(Long id);

    AnnouncementDto createAnnouncement(CreateAnnouncementRequest request, Long userId);

    AnnouncementDto updateAnnouncement(Long id, UpdateAnnouncementRequest request, Long userId);

    AnnouncementDto publishAnnouncement(Long id, Long userId);

    AnnouncementDto deactivateAnnouncement(Long id, Long userId);

    void deleteAnnouncement(Long id, Long userId);
}
