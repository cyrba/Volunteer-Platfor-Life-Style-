package com.tpu.volunteer.cache;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import tools.jackson.databind.json.JsonMapper;

import java.time.Duration;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class EventCacheServiceTest {
    private final StringRedisTemplate redis = mock(StringRedisTemplate.class);
    @SuppressWarnings("unchecked")
    private final ValueOperations<String, String> values = mock(ValueOperations.class);
    private final EventCacheService service = new EventCacheService(
            redis, JsonMapper.builder().build(), Duration.ofSeconds(60));

    @AfterEach
    void tearDown() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void storesListWithTtlOnMiss() {
        when(redis.opsForValue()).thenReturn(values);
        service.getEventsList(List::of);
        verify(values).set("events::all", "[]", Duration.ofSeconds(60));
    }

    @Test
    void doesNotCallLoaderOnHit() {
        when(redis.opsForValue()).thenReturn(values);
        when(values.get("events::all")).thenReturn("[]");
        assertEquals(List.of(), service.getEventsList(() -> fail("loader called")));
    }

    @Test
    void worksWithoutRedis() {
        when(redis.opsForValue()).thenThrow(new RuntimeException("down"));
        assertEquals(List.of(), service.getEventsList(List::of));
    }

    @Test
    void evictsImmediatelyOutsideTransaction() {
        service.evictAfterCommit(7L, true);

        verify(redis).delete("events::id:7");
        verify(redis).delete("events::all");
    }

    @Test
    void evictsOnlyAfterCommitInsideTransaction() {
        TransactionSynchronizationManager.initSynchronization();

        service.evictAfterCommit(7L, true);
        verify(redis, never()).delete(anyString());

        for (TransactionSynchronization synchronization :
                TransactionSynchronizationManager.getSynchronizations()) {
            synchronization.afterCommit();
        }

        verify(redis).delete("events::id:7");
        verify(redis).delete("events::all");
    }

    @Test
    void doesNotEvictOnRollback() {
        TransactionSynchronizationManager.initSynchronization();

        service.evictAfterCommit(7L, true);
        for (TransactionSynchronization synchronization :
                TransactionSynchronizationManager.getSynchronizations()) {
            synchronization.afterCompletion(TransactionSynchronization.STATUS_ROLLED_BACK);
        }

        verify(redis, never()).delete(anyString());
    }

    @Test
    void evictionFailureDoesNotPropagate() {
        doThrow(new RuntimeException("down")).when(redis).delete(anyString());

        assertDoesNotThrow(() -> service.evictAfterCommit(7L, true));
    }
}
