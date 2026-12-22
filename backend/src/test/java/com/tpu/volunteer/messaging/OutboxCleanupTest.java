package com.tpu.volunteer.messaging;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class OutboxCleanupTest {

    private static final Instant NOW = Instant.parse("2026-01-10T12:00:00Z");
    private static final Duration RETENTION = Duration.ofDays(7);

    private final OutboxRepository repository = mock(OutboxRepository.class);
    private final OutboxCleanup cleanup =
            new OutboxCleanup(repository, RETENTION, Clock.fixed(NOW, ZoneOffset.UTC));

    @Test
    void deletesOldSentMessages() {
        List<OutboxMessage> remaining = runCleanup(message(NOW.minus(Duration.ofDays(8))));

        assertTrue(remaining.isEmpty());
    }

    @Test
    void keepsFreshSentMessages() {
        List<OutboxMessage> remaining = runCleanup(message(NOW.minus(Duration.ofDays(1))));

        assertEquals(1, remaining.size());
    }

    @Test
    void keepsUnsentMessagesRegardlessOfAge() {
        List<OutboxMessage> remaining = runCleanup(message(null));

        assertEquals(1, remaining.size());
        assertNull(remaining.get(0).getSentAt());
    }

    @Test
    void usesRetentionWhenComputingCutoff() {
        when(repository.deleteSentBefore(any())).thenReturn(0L);

        cleanup.cleanup();

        verify(repository).deleteSentBefore(NOW.minus(RETENTION));
    }

    /**
     * Имитирует запрос репозитория (удаление только sentAt != null и sentAt < cutoff),
     * чтобы проверить взаимодействие очистки с тремя категориями записей.
     */
    private List<OutboxMessage> runCleanup(OutboxMessage... messages) {
        List<OutboxMessage> stored = new ArrayList<>(List.of(messages));
        when(repository.deleteSentBefore(any())).thenAnswer(invocation -> {
            Instant cutoff = invocation.getArgument(0);
            int before = stored.size();
            stored.removeIf(m -> m.getSentAt() != null && m.getSentAt().isBefore(cutoff));
            return (long) (before - stored.size());
        });

        cleanup.cleanup();

        return stored;
    }

    private static OutboxMessage message(Instant sentAt) {
        OutboxMessage message =
                new OutboxMessage(UUID.randomUUID(), Topics.CHAT_REQUESTS, "1", "{}");
        if (sentAt != null) {
            ReflectionTestUtils.setField(message, "sentAt", sentAt);
        }
        return message;
    }
}
