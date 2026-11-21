package com.tpu.volunteer.DTO;

import com.tpu.volunteer.entity.EventParticipant;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
public class EventParticipantResponse {
    private final Long userId;
    private final String name;
    private final String surname;
    private final String phoneNumber;
    private final String email;
    private final LocalDateTime registeredAt;

    public EventParticipantResponse(EventParticipant participant) {
        this.userId = participant.getUser().getId();
        this.name = participant.getUser().getName();
        this.surname = participant.getUser().getSurname();
        this.phoneNumber = participant.getUser().getPhoneNumber();
        this.email = participant.getUser().getEmail();
        this.registeredAt = participant.getRegisteredAt();
    }
}