package com.tpu.volunteer.DTO;

import com.tpu.volunteer.entity.Event;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
public class EventResponse {
    private final Long id;
    private final String title;
    private final String description;
    private final LocalDateTime dateTime;
    private final String location;

    private final Integer maxParticipants;
    private final long currentParticipants;
    private final long remainingPlaces;
    private final String vkInviteLink;
    private final Double durationHours;
    private final LocalDateTime createdAt;
    private final LocalDateTime updatedAt;
    private final String photoPath;
    private final String status;

    public EventResponse(Event event, long currentParticipants) {
        this.id = event.getId();
        this.title = event.getTitle();
        this.description = event.getDescription();
        this.dateTime = event.getDateTime();
        this.location = event.getLocation();
        this.status = String.valueOf(event.getStatus());

        this.maxParticipants = event.getMaxParticipants();
        this.currentParticipants = currentParticipants;
        this.vkInviteLink = event.getVkInviteLink();
        this.remainingPlaces = Math.max(0, event.getMaxParticipants() - currentParticipants);

        this.durationHours = event.getDurationHours();
        this.createdAt = event.getCreatedAt();
        this.updatedAt = event.getUpdatedAt();
        this.photoPath = event.getPhotoPath();
    }
}