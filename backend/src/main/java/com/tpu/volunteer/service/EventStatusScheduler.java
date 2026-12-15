
package com.tpu.volunteer.service;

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

    public EventStatusScheduler(EventRepository eventRepository) {
        this.eventRepository = eventRepository;
    }

    @Scheduled(fixedRate = 60000)
    @Transactional
    public void updateEventStatuses() {
        LocalDateTime now = LocalDateTime.now(ZoneId.of("Asia/Tomsk"));

        List<Event> eventsToComplete = new ArrayList<>();

        List<Event> activeEvents =
                eventRepository.findAllByStatus(Event.EventStatus.ACTIVE);

        for (Event event : activeEvents) {
            LocalDateTime endTime = event.getDateTime()
                    .plusSeconds(Math.round(event.getDurationHours() * 3600));

            if (!now.isBefore(endTime)) {
                eventsToComplete.add(event);
            } else if (!now.isBefore(event.getDateTime())) {
                event.setStatus(Event.EventStatus.STARTED);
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

        completeEvents(eventsToComplete);
    }

    private void completeEvents(List<Event> events) {
        for (Event event : events) {
            event.setStatus(Event.EventStatus.COMPLETED);
        }
    }
}
