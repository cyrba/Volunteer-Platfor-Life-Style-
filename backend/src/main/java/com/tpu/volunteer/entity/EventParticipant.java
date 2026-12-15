package com.tpu.volunteer.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.time.ZoneId;

@Getter
@Entity
@NoArgsConstructor
@Table(
        name = "event_participants",
        uniqueConstraints = {
                @UniqueConstraint(columnNames = {"event_id", "user_id"})
        }
)
public class EventParticipant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "event_id", nullable = false)
    private Event event;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;
    @Column(nullable = false)
    private boolean attended = false;

    private LocalDateTime registeredAt;

    public EventParticipant(Event event, User user) {
        this.event = event;
        this.user = user;
        this.registeredAt = LocalDateTime.now(ZoneId.of("Asia/Tomsk"));
    }

    public void setAttended(boolean attended) {
        this.attended = attended;
    }
}