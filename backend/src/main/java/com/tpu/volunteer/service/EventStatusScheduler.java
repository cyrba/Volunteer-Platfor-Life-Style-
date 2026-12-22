
package com.tpu.volunteer.service;

import com.tpu.volunteer.cache.EventCacheService;
import com.tpu.volunteer.entity.Event;
import com.tpu.volunteer.repository.EventRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;

@Service
public class EventStatusScheduler {

    private final EventRepository eventRepository;
    private final EventCacheService eventCacheService;

    public EventStatusScheduler(EventRepository eventRepository, EventCacheService eventCacheService) {
        this.eventRepository = eventRepository;
        this.eventCacheService = eventCacheService;
    }

    @Scheduled(fixedRate = 60000)
    @Transactional
    public void updateEventStatuses() {
        LocalDateTime now = LocalDateTime.now(ZoneId.of("Asia/Tomsk"));

        List<Event> eventsToComplete = new ArrayList<>();
        boolean changed = false;

        List<Event> activeEvents =
                eventRepository.findAllByStatus(Event.EventStatus.ACTIVE);

        for (Event event : activeEvents) {
            LocalDateTime endTime = event.getDateTime()
                    .plusSeconds(Math.round(event.getDurationHours() * 3600));

            if (!now.isBefore(endTime)) {
                eventsToComplete.add(event);
            } else if (!now.isBefore(event.getDateTime())) {
                event.setStatus(Event.EventStatus.STARTED);
                changed = true;
            }
        }

        List<Event> startedEvents =
                eventRepository.findAllByStatus(Event.EventStatus.STARTED);

        for (Event event : startedEvents) {
            LocalDateTime endTime = event.getDateTime()
                    .plusSeconds(Math.round(event.getDurationHours() * 3600));

            if (!now.isBefore(endTime)) {
                eventsToComplete.add(event);
            }
        }

        if (!eventsToComplete.isEmpty()) {
            completeEvents(eventsToComplete);
            changed = true;
        }

        if (changed) {
            eventCacheService.evictAfterCommit(null, true);
        }
    }

    private void completeEvents(List<Event> events) {
        for (Event event : events) {
            event.setStatus(Event.EventStatus.COMPLETED);
        }
    }
}
