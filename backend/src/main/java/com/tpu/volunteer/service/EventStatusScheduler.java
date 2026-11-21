package com.tpu.volunteer.service;

import com.tpu.volunteer.entity.Event;
import com.tpu.volunteer.entity.EventParticipant;
import com.tpu.volunteer.entity.User;
import com.tpu.volunteer.repository.EventParticipantRepository;
import com.tpu.volunteer.repository.EventRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class EventStatusScheduler {
    private final EventRepository eventRepository;
    private final EventParticipantRepository eventParticipantRepository;

    public EventStatusScheduler(EventRepository eventRepository, EventParticipantRepository eventParticipantRepository) {
        this.eventRepository = eventRepository;
        this.eventParticipantRepository = eventParticipantRepository;
    }
    @Value("${app.points.per-hour}") Long pointsPerHour;

    @Scheduled(fixedRate = 60000)
    @Transactional
    public void updateEventStatuses() {
        LocalDateTime now = LocalDateTime.now();

        List<Event> activeEvents =
                eventRepository.findAllByStatus(Event.EventStatus.ACTIVE);

        for (Event event : activeEvents) {
            LocalDateTime endTime = event.getDateTime()
                    .plusSeconds(Math.round(event.getDurationHours() * 3600));

            if (!now.isBefore(endTime)) {
                completeEvent(event);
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
                completeEvent(event);
            }
        }
    }
    private void completeEvent(Event event) {
        List<EventParticipant> participants =  eventParticipantRepository.findAllByEventId(event.getId());

        int points = (int) Math.round(
                event.getDurationHours() * pointsPerHour
        );

        for (EventParticipant participant : participants) {
            User user = participant.getUser();
            user.addPoints(points);
        }

        event.setStatus(Event.EventStatus.COMPLETED);
    }
}
