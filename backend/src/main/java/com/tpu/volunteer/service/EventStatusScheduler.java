package com.tpu.volunteer.service;

import com.tpu.volunteer.entity.Event;
import com.tpu.volunteer.entity.EventParticipant;
import com.tpu.volunteer.entity.PointsTransaction;
import com.tpu.volunteer.entity.User;
import com.tpu.volunteer.repository.EventParticipantRepository;
import com.tpu.volunteer.repository.EventRepository;
import com.tpu.volunteer.repository.PointsTransactionRepository;
import com.tpu.volunteer.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

@Service
public class EventStatusScheduler {
    private final EventRepository eventRepository;
    private final EventParticipantRepository eventParticipantRepository;
    private final PointsTransactionRepository pointsTransactionRepository;
    private final UserRepository userRepository;

    public EventStatusScheduler(EventRepository eventRepository, EventParticipantRepository eventParticipantRepository, PointsTransactionRepository pointsTransactionRepository, UserRepository userRepository) {
        this.eventRepository = eventRepository;
        this.eventParticipantRepository = eventParticipantRepository;
        this.pointsTransactionRepository = pointsTransactionRepository;
        this.userRepository = userRepository;
    }
    @Value("${app.points.per-hour}") Long pointsPerHour;

    @Scheduled(fixedRate = 60000)
    @Transactional
    public void updateEventStatuses() {
        LocalDateTime now = LocalDateTime.now(ZoneId.of("Asia/Tomsk"));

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
        List<EventParticipant> participants =
                eventParticipantRepository.findAllByEventIdOrderByRegisteredAtAsc(event.getId());

        int points = (int) Math.round(
                event.getDurationHours() * pointsPerHour
        );

        for (EventParticipant participant : participants) {
            User user = participant.getUser();

            boolean alreadyReceived = pointsTransactionRepository
                    .existsByEventIdAndUserId(event.getId(), user.getId());

            if (!alreadyReceived) {
                PointsTransaction pointsTransaction =
                        new PointsTransaction(event, user, points);

                pointsTransactionRepository.save(pointsTransaction);
            }

            Long totalPoints = pointsTransactionRepository
                    .sumAmountByUserId(user.getId());

            user.setTotalPoints(totalPoints.intValue());
            userRepository.save(user);
        }

        event.setStatus(Event.EventStatus.COMPLETED);
    }
}
