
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
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class EventStatusScheduler {

    private final EventRepository eventRepository;
    private final EventParticipantRepository eventParticipantRepository;
    private final PointsTransactionRepository pointsTransactionRepository;
    private final UserRepository userRepository;

    public EventStatusScheduler(
            EventRepository eventRepository,
            EventParticipantRepository eventParticipantRepository,
            PointsTransactionRepository pointsTransactionRepository,
            UserRepository userRepository
    ) {
        this.eventRepository = eventRepository;
        this.eventParticipantRepository = eventParticipantRepository;
        this.pointsTransactionRepository = pointsTransactionRepository;
        this.userRepository = userRepository;
    }

    @Value("${app.points.per-hour}")
    Long pointsPerHour;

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
        if (events.isEmpty()) {
            return;
        }

        List<Long> eventIds = events.stream()
                .map(Event::getId)
                .toList();

        List<EventParticipant> participants =
                eventParticipantRepository.findAllByEventIdIn(eventIds);

        List<Object[]> existingTransactions =
                pointsTransactionRepository.findEventUserIdsByEventIds(eventIds);

        Map<Long, Set<Long>> alreadyReceived = new HashMap<>();

        for (Object[] row : existingTransactions) {
            Long eventId = (Long) row[0];
            Long userId = (Long) row[1];

            alreadyReceived
                    .computeIfAbsent(eventId, id -> new HashSet<>())
                    .add(userId);
        }

        List<PointsTransaction> newTransactions = new ArrayList<>();
        Set<Long> affectedUserIds = new HashSet<>();

        for (EventParticipant participant : participants) {
            Event event = participant.getEvent();
            User user = participant.getUser();

            Set<Long> receivedUserIds = alreadyReceived
                    .computeIfAbsent(event.getId(), id -> new HashSet<>());

            if (!receivedUserIds.contains(user.getId())) {
                int points = (int) Math.round(
                        event.getDurationHours() * pointsPerHour
                );

                newTransactions.add(
                        new PointsTransaction(event, user, points)
                );

                receivedUserIds.add(user.getId());
                affectedUserIds.add(user.getId());
            }
        }

        if (!newTransactions.isEmpty()) {
            pointsTransactionRepository.saveAll(newTransactions);
            pointsTransactionRepository.flush();

            List<Object[]> totals =
                    pointsTransactionRepository.sumAmountsByUserIds(affectedUserIds);

            Map<Long, Long> totalPointsByUser = totals.stream()
                    .collect(Collectors.toMap(
                            row -> (Long) row[0],
                            row -> (Long) row[1]
                    ));

            List<User> users = userRepository.findAllById(affectedUserIds);

            for (User user : users) {
                Long totalPoints = totalPointsByUser.getOrDefault(
                        user.getId(), 0L
                );

                user.setTotalPoints(Math.toIntExact(totalPoints));
            }
        }

        for (Event event : events) {
            event.setStatus(Event.EventStatus.COMPLETED);
        }
    }
}
