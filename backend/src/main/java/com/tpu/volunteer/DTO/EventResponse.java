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
    private final long participantsCount;
    private final long remainingPlaces;
    private final Double durationHours;
    private final LocalDateTime createdAt;
    private final LocalDateTime updatedAt;
    private final String photoPath;

    public EventResponse(Event event, long participantsCount) {
        this.id = event.getId();
        this.title = event.getTitle();
        this.description = event.getDescription();
        this.dateTime = event.getDateTime();
        this.location = event.getLocation();
        this.maxParticipants = event.getMaxParticipants();
        this.participantsCount = participantsCount;
        this.remainingPlaces = Math.max(0, event.getMaxParticipants() - participantsCount);
        this.durationHours = event.getDurationHours();
        this.createdAt = event.getCreatedAt();
        this.updatedAt = event.getUpdatedAt();
        this.photoPath = event.getPhotoPath();
    }
}