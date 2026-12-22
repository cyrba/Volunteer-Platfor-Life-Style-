package ru.volunteer.vkbot.kafka;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;
import ru.volunteer.vkbot.exception.VkApiException;
import ru.volunteer.vkbot.service.VkApiService;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Properties;
import java.util.concurrent.TimeUnit;
import java.util.function.Supplier;

@Component
public class ChatRequestConsumer {
    private static final Logger log = LoggerFactory.getLogger(ChatRequestConsumer.class);
    private static final long PEER_OFFSET = 2_000_000_000L;
    private static final int ATTEMPTS = 3;

    private final VkApiService vk;
    private final ChatStateStore store;
    private final KafkaTemplate<String, String> kafka;
    private final long retryDelayMs;
    private final JsonMapper mapper = JsonMapper.builder().build();

    public ChatRequestConsumer(VkApiService vk, ChatStateStore store,
                               KafkaTemplate<String, String> kafka,
                               @Value("${app.vk.retry-delay-ms:2000}") long retryDelayMs) {
        this.vk = vk;
        this.store = store;
        this.kafka = kafka;
        this.retryDelayMs = retryDelayMs;
    }

    @KafkaListener(topics = "vk.chat.requests")
    public void onRequest(String payload) {
        JsonNode json = mapper.readTree(payload);
        long eventId = json.path("eventId").asLong(0);
        String title = json.path("title").asString("");
        if (eventId <= 0 || title.isBlank()) {
            throw new IllegalArgumentException("Некорректный запрос на создание беседы");
        }

        Properties state = store.load(eventId);
        if (!state.containsKey("status")) {
            process(eventId, title, state);
        }
        publish(eventId, state);
    }

    private void process(long eventId, String title, Properties state) {
        try {
            if (!state.containsKey("chatId")) {
                if (state.containsKey("started")) {
                    // Прошлая попытка оборвалась: беседа могла быть создана, повтор опасен.
                    fail(eventId, state, "Неизвестен результат прошлой попытки, проверьте VK");
                    return;
                }
                state.setProperty("started", "true");
                store.save(eventId, state);
                // Повторяем только явный отказ VK по лимитам (6, 9): беседа точно не создана.
                Long chatId = retry(() -> vk.createChat(title), false);
                state.setProperty("chatId", String.valueOf(chatId));
                store.save(eventId, state);
            }
            long peerId = PEER_OFFSET + Long.parseLong(state.getProperty("chatId"));
            String link = retry(() -> vk.getInviteLink(peerId), true);
            state.setProperty("peerId", String.valueOf(peerId));
            state.setProperty("inviteLink", link);
            state.setProperty("status", "CREATED");
            store.save(eventId, state);
        } catch (java.io.UncheckedIOException e) {
            throw e;
        } catch (RuntimeException e) {
            log.error("Не удалось создать беседу для мероприятия {}", eventId, e);
            fail(eventId, state, e.getClass().getSimpleName());
        }
    }

    private <T> T retry(Supplier<T> call, boolean idempotent) {
        for (int attempt = 1; ; attempt++) {
            try {
                return call.get();
            } catch (RuntimeException e) {
                boolean rateLimited = e instanceof VkApiException vkError
                        && (vkError.getErrorCode() == 6 || vkError.getErrorCode() == 9);
                if (attempt >= ATTEMPTS || !(idempotent || rateLimited)) {
                    throw e;
                }
                try {
                    Thread.sleep(retryDelayMs * attempt);
                } catch (InterruptedException interrupted) {
                    Thread.currentThread().interrupt();
                    throw e;
                }
            }
        }
    }

    private void fail(long eventId, Properties state, String error) {
        state.setProperty("status", "FAILED");
        state.setProperty("error", error);
        store.save(eventId, state);
    }

    private void publish(long eventId, Properties state) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("eventId", eventId);
        for (String name : new String[]{"status", "chatId", "peerId", "inviteLink", "error"}) {
            if (state.containsKey(name)) {
                result.put(name, state.getProperty(name));
            }
        }
        try {
            kafka.send("vk.chat.results", String.valueOf(eventId), mapper.writeValueAsString(result))
                    .get(10, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(e);
        } catch (java.util.concurrent.ExecutionException | java.util.concurrent.TimeoutException e) {
            throw new IllegalStateException("Не удалось отправить результат в Kafka", e);
        }
    }
}
