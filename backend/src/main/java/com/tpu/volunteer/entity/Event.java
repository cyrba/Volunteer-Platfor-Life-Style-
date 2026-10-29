package com.tpu.volunteer.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Getter
@NoArgsConstructor
@Table(name = "events")
public class Event {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String title;
    private String description;
    private LocalDateTime dateTime;
    private Integer maxParticipants;
    private Integer points;
    private String photoPath;
    private String location;
    public Event(String title, String description, LocalDateTime dateTime, String location, Integer maxParticipants , Integer points, String photoPath){
        this.title = title;
        this.description = description;
        this.dateTime = dateTime;
        this.maxParticipants = maxParticipants;
        this.points = points;
        this.photoPath = photoPath;
        this.location = location;
    }


}
