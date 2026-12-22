package com.tpu.volunteer.service;

import com.tpu.volunteer.cache.EventCacheService;
import com.tpu.volunteer.entity.Event;
import com.tpu.volunteer.repository.EventRepository;
import org.junit.jupiter.api.Test;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;

class EventStatusSchedulerTest {

    private final EventRepository repository = mock(EventRepository.class);
    private final EventCacheService cache = mock(EventCacheService.class);
    private final EventStatusScheduler scheduler =
            new EventStatusScheduler(repository, cache);

    @Test
    void completesFinishedEventAndEvictsCache() {
        Event event = event(LocalDateTime.now().minusHours(3), Event.EventStatus.ACTIVE);
        when(repository.findAllByStatus(Event.EventStatus.ACTIVE)).thenReturn(List.of(event));
        when(repository.findAllByStatus(Event.EventStatus.STARTED)).thenReturn(List.of());

        scheduler.updateEventStatuses();

        assertEquals(Event.EventStatus.COMPLETED, event.getStatus());
        verify(cache).evictAfterCommit(null, true);
    }

    @Test
    void startsEventAndEvictsCache() {
        Event event = event(LocalDateTime.now().minusMinutes(10), Event.EventStatus.ACTIVE);
        when(repository.findAllByStatus(Event.EventStatus.ACTIVE)).thenReturn(List.of(event));
        when(repository.findAllByStatus(Event.EventStatus.STARTED)).thenReturn(List.of());

        scheduler.updateEventStatuses();

        assertEquals(Event.EventStatus.STARTED, event.getStatus());
        verify(cache).evictAfterCommit(null, true);
    }

    @Test
    void doesNotEvictWhenNothingChanged() {
        Event event = event(LocalDateTime.now().plusDays(1), Event.EventStatus.ACTIVE);
        when(repository.findAllByStatus(Event.EventStatus.ACTIVE)).thenReturn(List.of(event));
        when(repository.findAllByStatus(Event.EventStatus.STARTED)).thenReturn(List.of());

        scheduler.updateEventStatuses();

        verifyNoInteractions(cache);
    }

    private static Event event(LocalDateTime dateTime, Event.EventStatus status) {
        Event event = new Event();
        event.setDateTime(dateTime);
        event.setDurationHours(1.0);
        event.setStatus(status);
        return event;
    }
}
