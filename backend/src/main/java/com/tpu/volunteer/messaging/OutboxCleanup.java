package com.tpu.volunteer.messaging;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

/**
 * Удаляет отправленные Outbox-записи старше срока хранения (по умолчанию 7 дней).
 * Неотправленные записи не трогает: это обеспечивает сам запрос репозитория.
 */
@Component
public class OutboxCleanup {

    private static final Logger log = LoggerFactory.getLogger(OutboxCleanup.class);

    private final OutboxRepository repository;
    private final Duration retention;
    private final Clock clock;

    public OutboxCleanup(
            OutboxRepository repository,
            @Value("${app.outbox.retention:7d}") Duration retention
    ) {
        this(repository, retention, Clock.systemUTC());
    }

    OutboxCleanup(OutboxRepository repository, Duration retention, Clock clock) {
        this.repository = repository;
        this.retention = retention;
        this.clock = clock;
    }

    @Scheduled(fixedDelayString = "${app.outbox.cleanup-interval-ms:86400000}")
    public void cleanup() {
        Instant cutoff = clock.instant().minus(retention);
        long deleted = repository.deleteSentBefore(cutoff);
        if (deleted > 0) {
            log.info("Очистка outbox: удалено {} отправленных записей старше {}", deleted, cutoff);
        }
    }
}
