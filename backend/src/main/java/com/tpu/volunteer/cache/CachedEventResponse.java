package com.tpu.volunteer.cache;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.tpu.volunteer.entity.Event;

import java.time.LocalDateTime;

public record CachedEventResponse(
        @JsonProperty Long id,
        @JsonProperty String title,
        @JsonProperty String description,
        @JsonProperty LocalDateTime dateTime,
        @JsonProperty String location,
        @JsonProperty Integer maxParticipants,
        @JsonProperty long currentParticipants,
        @JsonProperty long remainingPlaces,
        @JsonProperty Double durationHours,
        @JsonProperty LocalDateTime createdAt,
        @JsonProperty LocalDateTime updatedAt,
        @JsonProperty String photoPath,
        @JsonProperty String status,
        @JsonProperty String vkChatStatus,
        @JsonProperty String vkInviteLink
) {

    public static CachedEventResponse from(Event event, long currentParticipants) {
        long remaining = Math.max(0, event.getMaxParticipants() - currentParticipants);
        return new CachedEventResponse(
                event.getId(),
                event.getTitle(),
                event.getDescription(),
                event.getDateTime(),
                event.getLocation(),
                event.getMaxParticipants(),
                currentParticipants,
                remaining,
                event.getDurationHours(),
                event.getCreatedAt(),
                event.getUpdatedAt(),
                event.getPhotoPath(),
                String.valueOf(event.getStatus()),
                event.getVkChatStatus() == null
                        ? null : event.getVkChatStatus().name(),
                event.getVkInviteLink()
        );

    }
}
