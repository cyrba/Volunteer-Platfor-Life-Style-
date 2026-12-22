package com.tpu.volunteer.DTO;

import com.tpu.volunteer.cache.CachedEventResponse;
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
    private final Double durationHours;
    private final LocalDateTime createdAt;
    private final LocalDateTime updatedAt;
    private final String photoPath;
    private final String status;
    private final String vkChatStatus;
    private final String vkInviteLink;

    public EventResponse(Event event, long currentParticipants) {
        this.id = event.getId();
        this.title = event.getTitle();
        this.description = event.getDescription();
        this.dateTime = event.getDateTime();
        this.location = event.getLocation();
        this.status = String.valueOf(event.getStatus());

        this.maxParticipants = event.getMaxParticipants();
        this.currentParticipants = currentParticipants;
        this.remainingPlaces = Math.max(0, event.getMaxParticipants() - currentParticipants);

        this.durationHours = event.getDurationHours();
        this.createdAt = event.getCreatedAt();
        this.updatedAt = event.getUpdatedAt();
        this.photoPath = event.getPhotoPath();
        this.vkChatStatus = event.getVkChatStatus() == null
                ? null : event.getVkChatStatus().name();
        this.vkInviteLink = event.getVkInviteLink();
    }

    public EventResponse(CachedEventResponse cached) {
        this.id = cached.id();
        this.title = cached.title();
        this.description = cached.description();
        this.dateTime = cached.dateTime();
        this.location = cached.location();
        this.status = cached.status();

        this.maxParticipants = cached.maxParticipants();
        this.currentParticipants = cached.currentParticipants();
        this.remainingPlaces = cached.remainingPlaces();

        this.durationHours = cached.durationHours();
        this.createdAt = cached.createdAt();
        this.updatedAt = cached.updatedAt();
        this.photoPath = cached.photoPath();
        this.vkChatStatus = cached.vkChatStatus();
        this.vkInviteLink = cached.vkInviteLink();
    }
}