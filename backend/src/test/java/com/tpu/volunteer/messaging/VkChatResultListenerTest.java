package com.tpu.volunteer.messaging;

import com.tpu.volunteer.cache.EventCacheService;
import com.tpu.volunteer.entity.Event;
import com.tpu.volunteer.repository.EventRepository;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class VkChatResultListenerTest {
    private final EventRepository repository = mock(EventRepository.class);
    private final EventCacheService cache = mock(EventCacheService.class);
    private final VkChatResultListener listener = new VkChatResultListener(repository, cache);

    @Test
    void savesResultOnceOnRedelivery() {
        Event event = new Event();
        when(repository.findByIdForUpdate(1L)).thenReturn(Optional.of(event));
        String first = "{\"eventId\":1,\"status\":\"CREATED\",\"chatId\":\"5\",\"peerId\":\"2000000005\",\"inviteLink\":\"a\"}";

        listener.onResult(first);
        listener.onResult(first.replace("\"a\"", "\"b\""));

        assertEquals("a", event.getVkInviteLink());
        assertEquals(Event.VkChatStatus.CREATED, event.getVkChatStatus());
        verify(cache, times(1)).evictAfterCommit(1L, true);
    }

    @Test
    void evictsCacheAfterFailureResult() {
        Event event = new Event();
        when(repository.findByIdForUpdate(1L)).thenReturn(Optional.of(event));

        listener.onResult("{\"eventId\":1,\"status\":\"FAILED\",\"error\":\"vk down\"}");

        assertEquals(Event.VkChatStatus.FAILED, event.getVkChatStatus());
        verify(cache).evictAfterCommit(1L, true);
    }

    @Test
    void rejectsIncompleteSuccess() {
        assertThrows(IllegalArgumentException.class,
                () -> listener.onResult("{\"eventId\":1,\"status\":\"CREATED\"}"));
        verifyNoInteractions(repository);
        verifyNoInteractions(cache);
    }

    @Test
    void ignoresResultForDeletedEvent() {
        when(repository.findByIdForUpdate(9L)).thenReturn(Optional.empty());

        listener.onResult("{\"eventId\":9,\"status\":\"FAILED\"}");

        verifyNoInteractions(cache);
    }
}
