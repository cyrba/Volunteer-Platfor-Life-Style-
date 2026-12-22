package com.tpu.volunteer.messaging;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.concurrent.TimeUnit;

/** Доставка at-least-once: запись помечается отправленной только после подтверждения Kafka. */
@Component
public class OutboxPublisher {
    private static final Logger log = LoggerFactory.getLogger(OutboxPublisher.class);

    private final OutboxRepository repository;
    private final KafkaTemplate<String, String> kafka;

    public OutboxPublisher(OutboxRepository repository, KafkaTemplate<String, String> kafka) {
        this.repository = repository;
        this.kafka = kafka;
    }

    @Scheduled(fixedDelayString = "${app.outbox.delay-ms:2000}")
    public void publish() {
        for (OutboxMessage message : repository.findTop50BySentAtIsNullOrderByCreatedAtAsc()) {
            try {
                kafka.send(message.getTopic(), message.getMessageKey(), message.getPayload())
                        .get(10, TimeUnit.SECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return;
            } catch (Exception e) {
                log.warn("Kafka недоступна, сообщение {} будет отправлено позже", message.getId(), e);
                return;
            }
            message.markSent();
            repository.save(message);
        }
    }
}
