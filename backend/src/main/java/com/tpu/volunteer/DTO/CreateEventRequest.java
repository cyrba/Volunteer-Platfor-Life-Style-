package com.tpu.volunteer.DTO;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
public class CreateEventRequest {
    private String title;
    private String description;
    private LocalDateTime dateTime;
    private Integer maxParticipants;
    private String location;
    private Double durationHours;
}
