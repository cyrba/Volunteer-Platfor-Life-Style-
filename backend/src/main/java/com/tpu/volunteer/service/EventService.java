
package com.tpu.volunteer.service;

import com.tpu.volunteer.DTO.*;
import com.tpu.volunteer.cache.CachedEventResponse;
import com.tpu.volunteer.cache.EventCacheService;
import com.tpu.volunteer.entity.Event;
import com.tpu.volunteer.entity.EventParticipant;
import com.tpu.volunteer.entity.PointsTransaction;
import com.tpu.volunteer.entity.User;
import com.tpu.volunteer.exception.InvalidInputException;
import com.tpu.volunteer.exception.ResourceConflictException;
import com.tpu.volunteer.exception.ResourceNotFoundException;
import com.tpu.volunteer.messaging.VkChatOutbox;
import com.tpu.volunteer.repository.EventParticipantRepository;
import com.tpu.volunteer.repository.EventReminderRepository;
import com.tpu.volunteer.repository.EventRepository;
import com.tpu.volunteer.repository.PointsTransactionRepository;
import com.tpu.volunteer.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import static com.tpu.volunteer.entity.Event.EventStatus.*;

@Service
public class EventService {

    private static final Logger log =
            LoggerFactory.getLogger(EventService.class);

    @Value("${app.points.per-hour}")
    private int pointsPerHour;

    private final EventRepository eventRepository;
    private final FileStorageService fileStorageService;
    private final EventParticipantRepository eventParticipantRepository;
    private final EventReminderRepository eventReminderRepository;
    private final UserRepository userRepository;
    private final PointsTransactionRepository pointsTransactionRepository;
    private final VkBotClient vkBotClient;
    private final EventCacheService eventCacheService;
    private final VkChatOutbox vkChatOutbox;

    public EventService(
            EventRepository eventRepository,
            FileStorageService fileStorageService,
            EventParticipantRepository eventParticipantRepository,
            EventReminderRepository eventReminderRepository,
            UserRepository userRepository,
            PointsTransactionRepository pointsTransactionRepository,
            VkBotClient vkBotClient,
            EventCacheService eventCacheService, VkChatOutbox vkChatOutbox
    ) {
        this.eventRepository = eventRepository;
        this.fileStorageService = fileStorageService;
        this.eventParticipantRepository = eventParticipantRepository;
        this.eventReminderRepository = eventReminderRepository;
        this.userRepository = userRepository;
        this.pointsTransactionRepository = pointsTransactionRepository;
        this.vkBotClient = vkBotClient;
        this.eventCacheService = eventCacheService;
        this.vkChatOutbox = vkChatOutbox;
    }

    public List<EventResponse> getAllEvents() {
        return eventCacheService.getEventsList(this::loadAllEventsFromDb)
                .stream()
                .map(EventResponse::new)
                .toList();
    }

    private List<CachedEventResponse> loadAllEventsFromDb() {
        Map<Long, Long> participantCounts =
                eventParticipantRepository.countParticipantsByEvents()
                        .stream()
                        .collect(Collectors.toMap(
                                row -> (Long) row[0],
                                row -> (Long) row[1]
                        ));

        return eventRepository.findAllByOrderByDateTimeDesc()
                .stream()
                .map(event -> {
                    long currentParticipants = participantCounts.getOrDefault(event.getId(), 0L);
                    return CachedEventResponse.from(event, currentParticipants);
                })
                .toList();
    }

    private Event findEventEntityById(Long id) {
        return eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Событие не найдено"));
    }

    public EventResponse getEventById(Long id) {
        Event event = findEventEntityById(id);

        long currentParticipants = eventParticipantRepository.countByEventId(id);

        return new EventResponse(event, currentParticipants);
    }

    @Transactional
    public Event createEvent(CreateEventRequest request, MultipartFile photo) {
        String photoPath = fileStorageService.saveImage(photo);

        Event event = new Event(
                request.getTitle(),
                request.getDescription(),
                request.getDateTime(),
                request.getLocation(),
                request.getMaxParticipants(),
                request.getDurationHours(),
                photoPath
        );

        event.setVkChatStatus(Event.VkChatStatus.PENDING);
        Event saved = eventRepository.save(event);

        vkChatOutbox.requestChat(saved);
        eventCacheService.evictAfterCommit(saved.getId(), true);

        return saved;
    }

    private User getCurrentUser() {
        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        Long userId = Long.parseLong(authentication.getName());

        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Пользователь не найден"));
    }

    @Transactional
    public JoinEventResponse joinEvent(Long eventId) {
        Event event = eventRepository.findByIdForUpdate(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Событие не найдено"));
        User user = getCurrentUser();

        if (eventParticipantRepository.existsByEventIdAndUserId(eventId, user.getId())) {
            throw new ResourceConflictException("Вы уже записаны на это событие");
        }

        if (event.getStatus() != ACTIVE || !LocalDateTime.now(ZoneId.of("Asia/Tomsk")).isBefore(event.getDateTime())) {
            throw new ResourceConflictException("Запись на мероприятие закрыта");
        }

        long currentParticipants = eventParticipantRepository.countByEventId(eventId);

        if (currentParticipants >= event.getMaxParticipants()) {
            throw new ResourceConflictException("На событии нет свободных мест");
        }

        EventParticipant participant = new EventParticipant(event, user);

        eventParticipantRepository.save(participant);
        eventCacheService.evictAfterCommit(eventId, true);

        return new JoinEventResponse(event.getVkInviteLink());
    }

    @Transactional
    public void cancelJoinEvent(Long eventId) {
        Event event = findEventEntityById(eventId);
        User user = getCurrentUser();

        if (!eventParticipantRepository.existsByEventIdAndUserId(eventId, user.getId())) {
            throw new ResourceConflictException("Вы не записаны на это событие");
        }
        if (event.getStatus() != Event.EventStatus.ACTIVE || !LocalDateTime.now(ZoneId.of("Asia/Tomsk")).isBefore(event.getDateTime())) {
            throw new ResourceConflictException("Нельзя выписаться с начавшегося или прошедшего события");
        }
        eventReminderRepository.deleteByEventIdAndUserId(eventId, user.getId());
        eventParticipantRepository.deleteByEventIdAndUserId(eventId, user.getId());
        eventCacheService.evictAfterCommit(eventId, true);
    }

    @Transactional
    public void deleteEvent(Long id) {
        Event event = eventRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Событие не найдено"
                ));


        List<PointsTransaction> transactions =
                pointsTransactionRepository.findAllByEventId(id);

        List<Long> affectedUserIds = transactions.stream()
                .map(transaction -> transaction.getUser().getId())
                .distinct()
                .toList();

        pointsTransactionRepository.deleteAllByEventId(id);

        for (Long userId : affectedUserIds) {
            updateUserPoints(userId);
        }

        eventParticipantRepository.deleteAllByEventId(id);
        eventReminderRepository.deleteAllByEventId(id);

        String oldPhotoPath = event.getPhotoPath();

        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        fileStorageService.deleteImage(oldPhotoPath);
                    }
                }
        );

        eventRepository.delete(event);
        eventCacheService.evictAfterCommit(id, true);
    }

    @Transactional
    public void updateUserPoints(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Пользователь не найден"));

        Long totalPoints = pointsTransactionRepository.sumAmountByUserId(userId);

        user.setTotalPoints(totalPoints != null ? Math.toIntExact(totalPoints) : 0);
    }

    @Transactional
    public Event updateEvent(Long id, UpdateEventRequest request, MultipartFile photo) {
        Event event = findEventEntityById(id);

        if (event.getPointsAwardedAt() != null) {
            throw new ResourceConflictException(
                    "Нельзя изменить мероприятие: баллы уже начислены"
            );
        }

        Event.EventStatus oldStatus = event.getStatus();

        event.updateEvent(request);

        if (photo != null && !photo.isEmpty()) {
            String oldPhotoPath = event.getPhotoPath();

            String newPhotoPath = fileStorageService.saveImage(photo);

            event.setPhotoPath(newPhotoPath);

            if (oldPhotoPath != null) {
                TransactionSynchronizationManager.registerSynchronization(
                        new TransactionSynchronization() {
                            @Override
                            public void afterCommit() {
                                fileStorageService.deleteImage(oldPhotoPath);
                            }
                        }
                );
            }
        }
        LocalDateTime now = LocalDateTime.now(ZoneId.of("Asia/Tomsk"));
        LocalDateTime endTime = event.getDateTime()
                .plusSeconds(Math.round(event.getDurationHours() * 3600));
        if (oldStatus == COMPLETED && now.isBefore(endTime)) {
            List<PointsTransaction> transactions =
                    pointsTransactionRepository.findAllByEventId(id);

            List<Long> affectedUserIds = transactions.stream()
                    .map(transaction -> transaction.getUser().getId())
                    .distinct()
                    .toList();

            pointsTransactionRepository.deleteAllByEventId(id);

            for (Long userId : affectedUserIds) {
                updateUserPoints(userId);
            }

            event.setStatus(
                    now.isBefore(event.getDateTime())
                            ? ACTIVE
                            : STARTED
            );

        } else if (oldStatus == STARTED
                && now.isBefore(event.getDateTime())) {

            event.setStatus(ACTIVE);
        }

        eventCacheService.evictAfterCommit(id, true);
        return event;
    }

    @Transactional(readOnly = true)
    public List<EventParticipantResponse> getEventParticipants(Long eventId) {
        findEventEntityById(eventId);

        return eventParticipantRepository
                .findAllByEventIdOrderByRegisteredAtAsc(eventId)
                .stream()
                .map(EventParticipantResponse::new)
                .toList();
    }

    @Transactional
    public void removeEventParticipant(Long eventId, Long userId) {
        Event event = findEventEntityById(eventId);
        if (event.getPointsAwardedAt() != null) {
            throw new ResourceConflictException(
                    "Нельзя удалить участника: баллы за мероприятие уже начислены"
            );
        }

        if (!eventParticipantRepository.existsByEventIdAndUserId(eventId, userId)) {
            throw new ResourceNotFoundException("Участник не найден в этом событии");
        }

        eventReminderRepository.deleteByEventIdAndUserId(eventId, userId);

        if (pointsTransactionRepository.existsByEventIdAndUserId(eventId, userId)) {
            pointsTransactionRepository.deleteByEventIdAndUserId(eventId, userId);
            updateUserPoints(userId);
        }

        eventParticipantRepository.deleteByEventIdAndUserId(eventId, userId);
        eventCacheService.evictAfterCommit(eventId, true);
    }

    private void addPoints(Event event, User user, int amount) {
        PointsTransaction transaction =
                new PointsTransaction(event, user, amount);

        pointsTransactionRepository.save(transaction);
        updateUserPoints(user.getId());
    }
    @Transactional(readOnly = true)
    public List<BotEventResponse> getEventsAwaitingPoints() {
        return eventRepository
                .findAllByStatusAndPointsAwardedAtIsNullAndVkPeerIdIsNotNullOrderByDateTimeDesc(
                        Event.EventStatus.COMPLETED
                )
                .stream()
                .map(BotEventResponse::new)
                .toList();
    }
    @Transactional(readOnly = true)
    public List<BotEventParticipantResponse> getBotEventParticipants(Long eventId) {
        Event event = findEventEntityById(eventId);

        validateEventForPoints(event);

        return eventParticipantRepository
                .findAllByEventIdOrderByRegisteredAtAsc(eventId)
                .stream()
                .map(BotEventParticipantResponse::new)
                .toList();
    }

    private void validateEventForPoints(Event event) {
        if (event.getStatus() != Event.EventStatus.COMPLETED) {
            throw new ResourceConflictException(
                    "Мероприятие ещё не завершено"
            );
        }

        if (event.getPointsAwardedAt() != null) {
            throw new ResourceConflictException(
                    "Баллы за мероприятие уже начислены"
            );
        }

        if (event.getVkPeerId() == null) {
            throw new ResourceConflictException(
                    "У мероприятия нет VK-беседы"
            );
        }
    }
    @Transactional
    public boolean toggleParticipantAttendance(Long eventId, Long userId) {
        Event event = eventRepository.findByIdForUpdate(eventId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Мероприятие не найдено"
                ));

        if (event.getStatus() != Event.EventStatus.COMPLETED) {
            throw new IllegalStateException(
                    "Мероприятие ещё не завершено"
            );
        }

        if (event.getPointsAwardedAt() != null) {
            throw new IllegalStateException(
                    "Баллы за мероприятие уже начислены"
            );
        }

        EventParticipant participant = eventParticipantRepository
                .findByEventIdAndUserId(eventId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Участник мероприятия не найден"
                ));

        participant.setAttended(!participant.isAttended());

        return participant.isAttended();
    }
    @Transactional
    public void awardEventPoints(Long eventId, List<Long> attendedUserIds) {
        Event event = eventRepository.findByIdForUpdate(eventId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Мероприятие не найдено"
                ));

        validateEventForPoints(event);

        if (attendedUserIds == null) {
            throw new ResourceConflictException(
                    "Список присутствовавших не передан"
            );
        }

        Set<Long> attendedIds = new HashSet<>(attendedUserIds);

        if (attendedIds.size() != attendedUserIds.size()
                || attendedIds.contains(null)) {
            throw new ResourceConflictException(
                    "Список участников содержит повторяющиеся или некорректные ID"
            );
        }

        List<EventParticipant> participants =
                eventParticipantRepository.findAllByEventId(eventId);

        Set<Long> registeredIds = participants.stream()
                .map(participant -> participant.getUser().getId())
                .collect(Collectors.toSet());

        if (!registeredIds.containsAll(attendedIds)) {
            throw new ResourceConflictException(
                    "В списке присутствовавших есть незарегистрированные участники"
            );
        }

        List<EventParticipant> attendedParticipants = participants.stream()
                .filter(participant ->
                        attendedIds.contains(participant.getUser().getId()))
                .toList();

        if (event.getDurationHours() == null
                || event.getDurationHours() <= 0) {
            throw new InvalidInputException(
                    "Некорректная продолжительность мероприятия"
            );
        }

        long pointsValue = Math.round(
                event.getDurationHours() * pointsPerHour
        );

        if (pointsValue <= 0 || pointsValue > Integer.MAX_VALUE) {
            throw new InvalidInputException(
                    "Некорректное количество баллов"
            );
        }

        int points = (int) pointsValue;

        for (EventParticipant participant : participants) {
            participant.setAttended(
                    attendedIds.contains(participant.getUser().getId())
            );
        }

        if (!attendedParticipants.isEmpty()) {
            List<PointsTransaction> transactions = attendedParticipants.stream()
                    .map(participant -> new PointsTransaction(
                            event,
                            participant.getUser(),
                            points
                    ))
                    .toList();

            pointsTransactionRepository.saveAll(transactions);
            pointsTransactionRepository.flush();

            List<Long> userIds = attendedParticipants.stream()
                    .map(participant -> participant.getUser().getId())
                    .toList();

            List<Object[]> balances =
                    pointsTransactionRepository.sumAmountsByUserIds(userIds);

            Map<Long, Long> balanceMap = balances.stream()
                    .collect(Collectors.toMap(
                            row -> ((Number) row[0]).longValue(),
                            row -> ((Number) row[1]).longValue()
                    ));

            for (EventParticipant participant : attendedParticipants) {
                User user = participant.getUser();

                user.setTotalPoints(
                        Math.toIntExact(
                                balanceMap.getOrDefault(user.getId(), 0L)
                        )
                );
            }
        }

        event.setPointsAwardedAt(
                LocalDateTime.now(ZoneId.of("Asia/Tomsk"))
        );

        sendVkCompletionMessage(
                event,
                attendedParticipants.size(),
                points
        );
    }

    private void sendVkCompletionMessage(
            Event event,
            int awardedParticipants,
            int points
    ) {
        Long peerId = event.getVkPeerId();

        if (peerId == null) {
            return;
        }

        String title = event.getTitle() != null
                ? event.getTitle()
                : "Мероприятие";

        String message = "Мероприятие «" + title + "» завершено. "
                + (awardedParticipants > 0
                ? "Баллы (" + points + ") начислены "
                        + awardedParticipants + " участникам."
                : "Баллы никому не начислены.");

        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        try {
                            vkBotClient.sendMessage(peerId, message);
                        } catch (Exception exception) {
                            log.warn(
                                    "Не удалось отправить итоговое сообщение в VK-беседу {}",
                                    peerId,
                                    exception
                            );
                        }
                    }
                }
        );
    }
}
