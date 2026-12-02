
package com.tpu.volunteer.service;

import com.tpu.volunteer.entity.Event;
import com.tpu.volunteer.entity.EventParticipant;
import com.tpu.volunteer.entity.EventReminder;
import com.tpu.volunteer.repository.EventParticipantRepository;
import com.tpu.volunteer.repository.EventReminderRepository;
import com.tpu.volunteer.repository.EventRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class EventReminderScheduler {

    private static final ZoneId ZONE = ZoneId.of("Asia/Tomsk");

    private final EventRepository eventRepository;
    private final EventParticipantRepository participantRepository;
    private final EventReminderRepository reminderRepository;
    private final EmailService emailService;

    public EventReminderScheduler(
            EventRepository eventRepository,
            EventParticipantRepository participantRepository,
            EventReminderRepository reminderRepository,
            EmailService emailService
    ) {
        this.eventRepository = eventRepository;
        this.participantRepository = participantRepository;
        this.reminderRepository = reminderRepository;
        this.emailService = emailService;
    }

    @Scheduled(fixedRate = 60000)
    public void sendReminders() {
        LocalDateTime now = LocalDateTime.now(ZONE);
        LocalDateTime limit = now.plusHours(24);

        List<Event> events = eventRepository
                .findAllByStatusAndDateTimeBetween(
                        Event.EventStatus.ACTIVE,
                        now,
                        limit
                );

        if (events.isEmpty()) {
            return;
        }

        List<Long> eventIds = events.stream()
                .map(Event::getId)
                .toList();

        Map<Long, List<EventParticipant>> participantsByEventId =
                participantRepository.findAllByEventIdIn(eventIds)
                        .stream()
                        .collect(Collectors.groupingBy(
                                participant -> participant.getEvent().getId()
                        ));
        Map<Long, Set<Long>> remindedUsersByEventId =
                reminderRepository.findRemindedUserIdsByEventIds(eventIds)
                        .stream()
                        .collect(Collectors.groupingBy(
                                row -> (Long) row[0],
                                Collectors.mapping(
                                        row -> (Long) row[1],
                                        Collectors.toSet()
                                )
                        ));

        for (Event event : events) {
            Set<Long> remindedUserIds =
                    remindedUsersByEventId.computeIfAbsent(
                            event.getId(),
                            id -> new java.util.HashSet<>()
                    );

            List<EventParticipant> participants =
                    participantsByEventId.getOrDefault(
                            event.getId(),
                            List.of()
                    );

            for (EventParticipant participant : participants) {
                Long userId = participant.getUser().getId();

                if (remindedUserIds.contains(userId)) {
                    continue;
                }

                String email = participant.getUser().getEmail();
                String message = """
                        Здравствуйте!

                        Напоминаем, что вы записаны на мероприятие: %s.

                        Время начала: %s
                        Место проведения: %s

                        Будем рады вас видеть!
                        """.formatted(
                        event.getTitle(),
                        event.getDateTime(),
                        event.getLocation()
                );

                try {
                    emailService.sendEmail(email, "Напоминание о мероприятии", message);
                    reminderRepository.save(new EventReminder(event, participant.getUser()));
                    remindedUserIds.add(userId);
                } catch (Exception e) {
                    System.err.println("Не удалось отправить напоминание пользователю " + userId + ": " + e.getMessage());
                }
            }
        }
    }
}
