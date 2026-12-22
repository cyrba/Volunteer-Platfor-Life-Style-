package com.tpu.volunteer.messaging;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "outbox_messages")
@Getter
@NoArgsConstructor
public class OutboxMessage {
    @Id
    private UUID id;
    private String topic;
    private String messageKey;
    @Column(columnDefinition = "text")
    private String payload;
    private Instant createdAt;
    private Instant sentAt;

    public OutboxMessage(UUID id, String topic, String messageKey, String payload) {
        this.id = id;
        this.topic = topic;
        this.messageKey = messageKey;
        this.payload = payload;
        this.createdAt = Instant.now();
    }

    public void markSent() {
        this.sentAt = Instant.now();
    }
}
