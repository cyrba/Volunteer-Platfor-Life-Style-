package com.tpu.volunteer.DTO;

import com.tpu.volunteer.entity.Event;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
public class BotEventResponse {

    private final Long id;
    private final String title;
    private final LocalDateTime dateTime;
    private final Long vkPeerId;

    public BotEventResponse(Event event) {
        this.id = event.getId();
        this.title = event.getTitle();
        this.dateTime = event.getDateTime();
        this.vkPeerId = event.getVkPeerId();
    }
}