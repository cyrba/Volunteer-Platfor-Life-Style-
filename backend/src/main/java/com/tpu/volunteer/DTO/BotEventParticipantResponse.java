package com.tpu.volunteer.DTO;

import com.tpu.volunteer.entity.EventParticipant;
import lombok.Getter;

@Getter
public class BotEventParticipantResponse {

    private final Long userId;
    private final String name;
    private final String surname;
    private final boolean attended;

    public BotEventParticipantResponse(EventParticipant participant) {
        this.userId = participant.getUser().getId();
        this.name = participant.getUser().getName();
        this.surname = participant.getUser().getSurname();
        this.attended = participant.isAttended();
    }
}