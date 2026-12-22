package com.tpu.volunteer.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.tpu.volunteer.DTO.UpdateEventRequest;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;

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
    @JsonIgnore
    @OneToMany(mappedBy = "event")
    private List<PointsTransaction> pointsTransactions = new ArrayList<>();

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String title;

    public void setTitle(String title) {
        this.title = title;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public void setDateTime(LocalDateTime dateTime) {
        this.dateTime = dateTime;
    }

    public void setMaxParticipants(Integer maxParticipants) {
        this.maxParticipants = maxParticipants;
    }

    public void setStatus(EventStatus status) {
        this.status = status;
    }

    public void setDurationHours(Double durationHours) {
        this.durationHours = durationHours;
    }

    public void setLocation(String location) {
        this.location = location;
    }
    public void setPhotoPath(String photoPath) {
        this.photoPath = photoPath;
    }
    public void setVkChatId(Long vkChatId) {
        this.vkChatId = vkChatId;
    }

    public void setVkPeerId(Long vkPeerId) {
        this.vkPeerId = vkPeerId;
    }
    public VkChatStatus getVkChatStatus() {
        return vkChatStatus;
    }

    public void setVkChatStatus(VkChatStatus vkChatStatus) {
        this.vkChatStatus = vkChatStatus;
    }

    public void setVkInviteLink(String vkInviteLink) {
        this.vkInviteLink = vkInviteLink;
    }
    public void setPointsAwardedAt(LocalDateTime pointsAwardedAt) {
        this.pointsAwardedAt = pointsAwardedAt;
    }
    private String description;
    private LocalDateTime dateTime;
    private Integer maxParticipants;
    private Double durationHours;
    private String photoPath;
    private String location;
    @JsonIgnore
    private Long vkChatId;
    @JsonIgnore
    private Long vkPeerId;
    @JsonIgnore
    @Column(length = 512)
    private String vkInviteLink;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime pointsAwardedAt;
    @Enumerated(EnumType.STRING)
    private EventStatus status = EventStatus.ACTIVE;
    public enum VkChatStatus {
        PENDING,
        CREATED,
        FAILED
    }
    @JsonIgnore
    @Enumerated(EnumType.STRING)
    private VkChatStatus vkChatStatus;


    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now(ZoneId.of("Asia/Tomsk"));
        updatedAt = LocalDateTime.now(ZoneId.of("Asia/Tomsk"));
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now(ZoneId.of("Asia/Tomsk"));
    }

    public Event(String title, String description, LocalDateTime dateTime, String location,
                 Integer maxParticipants, Double durationHours, String photoPath) {
        this.title = title;
        this.description = description;
        this.dateTime = dateTime;
        this.maxParticipants = maxParticipants;
        this.durationHours = durationHours;
        this.photoPath = photoPath;
        this.location = location;
    }

    public void updateEvent(UpdateEventRequest request) {
        if (request.getTitle() != null) {
            this.title = request.getTitle();
        }
        if (request.getDescription() != null) {
            this.description = request.getDescription();
        }
        if (request.getDateTime() != null) {
            this.dateTime = request.getDateTime();
        }
        if (request.getMaxParticipants() != null) {
            this.maxParticipants = request.getMaxParticipants();
        }
        if (request.getDurationHours() != null) {
            this.durationHours = request.getDurationHours();
        }

        if (request.getLocation() != null) {
            this.location = request.getLocation();
        }
    }



}
