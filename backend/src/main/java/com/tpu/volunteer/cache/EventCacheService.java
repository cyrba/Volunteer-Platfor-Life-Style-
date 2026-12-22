package com.tpu.volunteer.cache;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.util.List;
import java.util.function.Supplier;

@Service
public class EventCacheService {

    private static final Logger log = LoggerFactory.getLogger(EventCacheService.class);

    private static final String CACHE_PREFIX = "events";
    private static final String ALL_KEY = CACHE_PREFIX + "::all";
    private static final String ID_PREFIX = CACHE_PREFIX + "::id:";
    private static final TypeReference<List<CachedEventResponse>> EVENTS_LIST_TYPE =
            new TypeReference<>() {
            };

    private final StringRedisTemplate redis;
    private final ObjectMapper redisObjectMapper;
    private final Duration ttl;

    public EventCacheService(
            StringRedisTemplate redis,
            @Qualifier("redisObjectMapper") ObjectMapper redisObjectMapper,
            @Value("${app.cache.events.ttl:60s}") Duration ttl
    ) {
        this.redis = redis;
        this.redisObjectMapper = redisObjectMapper;
        this.ttl = ttl;
    }

    public List<CachedEventResponse> getEventsList(
            Supplier<List<CachedEventResponse>> loader
    ) {
        String json = getQuietly(ALL_KEY, "списка событий");

        if (json == null) {
            return loadAndCache(ALL_KEY, loader);
        }

        try {
            return redisObjectMapper.readValue(json, EVENTS_LIST_TYPE);
        } catch (Exception e) {
            log.warn("Повреждённые данные в кэше списка событий, перечитываем из БД", e);
            return loadAndCache(ALL_KEY, loader);
        }
    }


    public CachedEventResponse getEvent(
            Long eventId,
            Supplier<CachedEventResponse> loader
    ) {
        String key = idKey(eventId);
        String json = getQuietly(key, "события id=" + eventId);

        if (json == null) {
            return loadAndCacheEvent(key, eventId, loader);
        }

        try {
            return redisObjectMapper.readValue(json, CachedEventResponse.class);
        } catch (Exception e) {
            log.warn("Повреждённые данные в кэше события id={}, перечитываем из БД", eventId, e);
            return loadAndCacheEvent(key, eventId, loader);
        }
    }


    public void evictAll() {
        runQuietly(() -> redis.delete(ALL_KEY), "очистка кэша списка событий");
    }


    public void evictEvent(Long eventId) {
        if (eventId == null) {
            return;
        }
        runQuietly(
                () -> redis.delete(idKey(eventId)),
                "очистка кэша события id=" + eventId
        );
    }


    public void evictAfterCommit(Long eventId, boolean alsoList) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(
                    new TransactionSynchronization() {
                        @Override
                        public void afterCommit() {
                            evictEvent(eventId);
                            if (alsoList) {
                                evictAll();
                            }
                        }
                    }
            );
        } else {
            evictEvent(eventId);
            if (alsoList) {
                evictAll();
            }
        }
    }

    private List<CachedEventResponse> loadAndCache(
            String key,
            Supplier<List<CachedEventResponse>> loader
    ) {
        List<CachedEventResponse> value = loader.get();
        put(key, value);
        return value;
    }

    private CachedEventResponse loadAndCacheEvent(
            String key,
            Long eventId,
            Supplier<CachedEventResponse> loader
    ) {
        CachedEventResponse value = loader.get();
        if (value != null) {
            put(key, value);
        }
        return value;
    }


    private String getQuietly(String key, String description) {
        try {
            return redis.opsForValue().get(key);
        } catch (Exception e) {
            log.warn("Redis недоступен при чтении {} (читаем из БД)", description, e);
            return null;
        }
    }

    private void put(String key, Object value) {
        try {
            String json = redisObjectMapper.writeValueAsString(value);
            redis.opsForValue().set(key, json, ttl);
        } catch (Exception e) {
            log.warn(
                    "Ошибка Redis при записи кэша key={}, пропускаем (БД — источник истины)",
                    key,
                    e
            );
        }
    }

    private void runQuietly(Runnable action, String description) {
        try {
            action.run();
        } catch (Exception e) {
            log.warn("Redis-операция не выполнена: {}", description, e);
        }
    }

    private static String idKey(Long eventId) {
        return ID_PREFIX + eventId;
    }
}
