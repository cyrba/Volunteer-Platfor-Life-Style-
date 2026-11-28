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

        for (Event event : eventRepository.findAll()) {
            if (event.getStatus() != Event.EventStatus.ACTIVE) {
                continue;
            }
            if (event.getDateTime().isBefore(now)
                    || event.getDateTime().isAfter(limit)) {
                continue;
            }
            for (EventParticipant participant :
                    participantRepository.findAllByEventId(event.getId())) {
                Long userId = participant.getUser().getId();

                if (reminderRepository.existsByEventIdAndUserId(
                        event.getId(), userId)) {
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
                } catch (Exception e) {
                    System.err.println("Не удалось отправить напоминание пользователю " + userId + ": " + e.getMessage());
                }
            }
        }
    }
}