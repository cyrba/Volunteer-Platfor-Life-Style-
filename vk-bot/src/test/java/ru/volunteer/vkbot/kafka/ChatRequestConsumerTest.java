package ru.volunteer.vkbot.kafka;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.kafka.core.KafkaTemplate;
import ru.volunteer.vkbot.exception.VkApiException;
import ru.volunteer.vkbot.service.VkApiService;

import java.nio.file.Path;
import java.util.concurrent.CompletableFuture;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ChatRequestConsumerTest {
    private static final String REQUEST = "{\"eventId\":1,\"title\":\"t\"}";
    private final VkApiService vk = mock(VkApiService.class);
    @SuppressWarnings("unchecked")
    private final KafkaTemplate<String, String> kafka = mock(KafkaTemplate.class);
    @TempDir
    Path dir;

    private ChatRequestConsumer consumer() {
        when(kafka.send(anyString(), anyString(), anyString()))
                .thenReturn(CompletableFuture.completedFuture(null));
        return new ChatRequestConsumer(vk, new ChatStateStore(dir.toString()), kafka, 0);
    }

    @Test
    void redeliveryDoesNotCreateSecondChat() {
        when(vk.createChat("t")).thenReturn(5L);
        when(vk.getInviteLink(2_000_000_005L)).thenReturn("link");

        consumer().onRequest(REQUEST);
        consumer().onRequest(REQUEST);

        verify(vk, times(1)).createChat("t");
        verify(kafka, times(2)).send(eq("vk.chat.results"), eq("1"), contains("CREATED"));
    }

    @Test
    void retriesRateLimitAndThenReportsFailure() {
        when(vk.createChat("t")).thenThrow(new VkApiException(6, "rate"));

        consumer().onRequest(REQUEST);

        verify(vk, times(3)).createChat("t");
        verify(kafka).send(eq("vk.chat.results"), eq("1"), contains("FAILED"));
    }

    @Test
    void rejectsInvalidMessage() {
        assertThrows(IllegalArgumentException.class, () -> consumer().onRequest("{}"));
        verifyNoInteractions(vk);
    }
}
