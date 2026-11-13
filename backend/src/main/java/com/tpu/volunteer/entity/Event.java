package com.tpu.volunteer.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Getter
@NoArgsConstructor
@Table(name = "events")
public class Event {
    public enum EventStatus {
        ACTIVE,
        STARTED,
        COMPLETED
    }
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String title;
    private String description;
    private LocalDateTime dateTime;
    private Integer maxParticipants;
    private Double durationHours;
    private String photoPath;
    private String location;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    @Enumerated(EnumType.STRING)
    private EventStatus status = EventStatus.ACTIVE;
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
    public Event(String title, String description, LocalDateTime dateTime, String location,
                 Integer maxParticipants , Double durationHours, String photoPath){
        this.title = title;
        this.description = description;
        this.dateTime = dateTime;
        this.maxParticipants = maxParticipants;
        this.durationHours = durationHours;
        this.photoPath = photoPath;
        this.location = location;
    }


}
