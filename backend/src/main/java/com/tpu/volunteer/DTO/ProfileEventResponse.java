
package com.tpu.volunteer.DTO;

import com.tpu.volunteer.entity.Event;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
public class ProfileEventResponse {

    private final Long id;
    private final String title;
    private final String description;
    private final LocalDateTime dateTime;
    private final String location;
    private final String photoPath;
    private final Event.EventStatus status;
    private final Long currentParticipants;
    private final Integer maxParticipants;
    private final String vkInviteLink;

    public ProfileEventResponse(Event event, Long currentParticipants) {
        this.id = event.getId();
        this.title = event.getTitle();
        this.description = event.getDescription();
        this.dateTime = event.getDateTime();
        this.location = event.getLocation();
        this.photoPath = event.getPhotoPath();
        this.status = event.getStatus();
        this.currentParticipants = currentParticipants;
        this.maxParticipants = event.getMaxParticipants();
        this.vkInviteLink = event.getVkInviteLink();
    }
}
