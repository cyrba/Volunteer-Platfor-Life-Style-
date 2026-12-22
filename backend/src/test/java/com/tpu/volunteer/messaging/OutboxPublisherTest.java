package com.tpu.volunteer.messaging;

import org.junit.jupiter.api.Test;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class OutboxPublisherTest {

    private final OutboxRepository repository = mock(OutboxRepository.class);
    @SuppressWarnings("unchecked")
    private final KafkaTemplate<String, String> kafka = mock(KafkaTemplate.class);
    private final OutboxPublisher publisher = new OutboxPublisher(repository, kafka);

    @Test
    void marksMessageSentOnlyAfterKafkaAck() {
        OutboxMessage message = message("1");
        when(repository.findTop50BySentAtIsNullOrderByCreatedAtAsc()).thenReturn(List.of(message));
        when(kafka.send(anyString(), anyString(), anyString())).thenReturn(completed());

        publisher.publish();

        assertNotNull(message.getSentAt());
        verify(repository).save(message);
    }

    @Test
    void keepsMessageUnsentWhenKafkaFails() {
        OutboxMessage message = message("1");
        when(repository.findTop50BySentAtIsNullOrderByCreatedAtAsc()).thenReturn(List.of(message));
        when(kafka.send(anyString(), anyString(), anyString()))
                .thenReturn(CompletableFuture.failedFuture(new RuntimeException("kafka down")));

        publisher.publish();

        assertNull(message.getSentAt());
        verify(repository, never()).save(any());
    }

    @Test
    void stopsBatchAfterFirstFailure() {
        OutboxMessage first = message("1");
        OutboxMessage second = message("2");
        when(repository.findTop50BySentAtIsNullOrderByCreatedAtAsc())
                .thenReturn(List.of(first, second));
        when(kafka.send(anyString(), eq("1"), anyString()))
                .thenReturn(CompletableFuture.failedFuture(new RuntimeException("kafka down")));

        publisher.publish();

        assertNull(first.getSentAt());
        assertNull(second.getSentAt());
        verify(kafka, never()).send(anyString(), eq("2"), anyString());
    }

    private static OutboxMessage message(String key) {
        return new OutboxMessage(UUID.randomUUID(), Topics.CHAT_REQUESTS, key, "{}");
    }

    private static CompletableFuture<SendResult<String, String>> completed() {
        return CompletableFuture.completedFuture(null);
    }
}
