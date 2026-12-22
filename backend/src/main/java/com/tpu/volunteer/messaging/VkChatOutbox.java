package com.tpu.volunteer.messaging;

import com.tpu.volunteer.entity.Event;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import java.util.Map;
import java.util.UUID;

/** Кладёт запрос на создание беседы в outbox в той же транзакции, что и мероприятие. */
@Component
public class VkChatOutbox {
    private final OutboxRepository repository;
    private final JsonMapper mapper = JsonMapper.builder().build();

    public VkChatOutbox(OutboxRepository repository) {
        this.repository = repository;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void requestChat(Event event) {
        UUID messageId = UUID.randomUUID();
        String payload = mapper.writeValueAsString(Map.of(
                "messageId", messageId.toString(),
                "eventId", event.getId(),
                "title", event.getTitle()));
        repository.save(new OutboxMessage(
                messageId, Topics.CHAT_REQUESTS, event.getId().toString(), payload));
    }
}
