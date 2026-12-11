package com.rbg.institute.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "material_view_logs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class MaterialViewLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "material_id", nullable = false)
    private CourseMaterial material;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id")
    private Student student;

    @CreationTimestamp
    @Column(name = "viewed_at", updatable = false, nullable = false)
    private LocalDateTime viewedAt;

    @Column(name = "duration_seconds")
    private Integer durationSeconds;

    @Column(name = "completed", nullable = false)
    private Boolean completed = false;

    @Column(name = "access_source", nullable = false, length = 30)
    private String accessSource = "WEB_VIEWER";

    @Column(name = "ip_address", length = 64)
    private String ipAddress;
}

