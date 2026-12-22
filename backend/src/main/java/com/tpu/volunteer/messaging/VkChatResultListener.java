package com.tpu.volunteer.messaging;

import com.tpu.volunteer.cache.EventCacheService;
import com.tpu.volunteer.entity.Event;
import com.tpu.volunteer.repository.EventRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@Component
public class VkChatResultListener {
    private static final Logger log = LoggerFactory.getLogger(VkChatResultListener.class);

    private final EventRepository eventRepository;
    private final EventCacheService eventCacheService;
    private final JsonMapper mapper = JsonMapper.builder().build();

    public VkChatResultListener(EventRepository eventRepository, EventCacheService eventCacheService) {
        this.eventRepository = eventRepository;
        this.eventCacheService = eventCacheService;
    }

    @KafkaListener(topics = Topics.CHAT_RESULTS)
    @Transactional
    public void onResult(String payload) {
        JsonNode json = mapper.readTree(payload);
        long eventId = json.path("eventId").asLong(0);
        String status = json.path("status").asString("");
        long chatId = json.path("chatId").asLong(0);
        long peerId = json.path("peerId").asLong(0);
        String link = json.path("inviteLink").asString("");

        boolean created = status.equals("CREATED") && chatId > 0 && peerId > 0 && !link.isBlank();
        if (eventId <= 0 || (!created && !status.equals("FAILED"))) {
            throw new IllegalArgumentException("Некорректный результат создания беседы");
        }

        Event event = eventRepository.findByIdForUpdate(eventId).orElse(null);
        if (event == null) {
            log.warn("Результат для удалённого мероприятия {} пропущен", eventId);
            return;
        }
        if (event.getVkChatStatus() == Event.VkChatStatus.CREATED) {
            return; // повторная доставка
        }
        if (created) {
            event.setVkChatId(chatId);
            event.setVkPeerId(peerId);
            event.setVkInviteLink(link);
            event.setVkChatStatus(Event.VkChatStatus.CREATED);
        } else {
            event.setVkChatStatus(Event.VkChatStatus.FAILED);
            log.error("VK-беседа для мероприятия {} не создана: {}",
                    eventId, json.path("error").asString(""));
        }
        // vkChatStatus / vkInviteLink входят в кэш списка мероприятий (Redis).
        eventCacheService.evictAfterCommit(eventId, true);
    }
}
