package com.tpu.volunteer.service;

import com.tpu.volunteer.cache.EventCacheService;
import com.tpu.volunteer.entity.Event;
import com.tpu.volunteer.entity.EventParticipant;
import com.tpu.volunteer.entity.User;
import com.tpu.volunteer.exception.ResourceConflictException;
import com.tpu.volunteer.messaging.VkChatOutbox;
import com.tpu.volunteer.repository.EventParticipantRepository;
import com.tpu.volunteer.repository.EventReminderRepository;
import com.tpu.volunteer.repository.EventRepository;
import com.tpu.volunteer.repository.PointsTransactionRepository;
import com.tpu.volunteer.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class EventServicePointsTest {

    private EventRepository eventRepository;
    private EventParticipantRepository eventParticipantRepository;
    private PointsTransactionRepository pointsTransactionRepository;
    private VkBotClient vkBotClient;
    private EventService eventService;
    private VkChatOutbox vkChatOutbox;

    @BeforeEach
    void setUp() {
        eventRepository = mock(EventRepository.class);
        eventParticipantRepository = mock(EventParticipantRepository.class);
        pointsTransactionRepository = mock(PointsTransactionRepository.class);
        vkBotClient = mock(VkBotClient.class);
        vkChatOutbox = mock(VkChatOutbox.class);

        eventService = new EventService(
                eventRepository,
                mock(FileStorageService.class),
                eventParticipantRepository,
                mock(EventReminderRepository.class),
                mock(UserRepository.class),
                pointsTransactionRepository,
                vkBotClient,
                mock(EventCacheService.class),
                vkChatOutbox
        );

        ReflectionTestUtils.setField(eventService, "pointsPerHour", 10);
        TransactionSynchronizationManager.initSynchronization();
    }

    @AfterEach
    void tearDown() {
        TransactionSynchronizationManager.clearSynchronization();
    }

    @Test
    void rejectsEventThatIsNotCompleted() {
        Event event = event(Event.EventStatus.ACTIVE);
        when(eventRepository.findByIdForUpdate(10L))
                .thenReturn(Optional.of(event));

        assertThrows(
                ResourceConflictException.class,
                () -> eventService.awardEventPoints(10L, List.of())
        );

        verify(pointsTransactionRepository, never()).saveAll(any());
    }

    @Test
    void rejectsAlreadyAwardedEvent() {
        Event event = event(Event.EventStatus.COMPLETED);
        event.setPointsAwardedAt(LocalDateTime.now());
        when(eventRepository.findByIdForUpdate(10L))
                .thenReturn(Optional.of(event));

        assertThrows(
                ResourceConflictException.class,
                () -> eventService.awardEventPoints(10L, List.of())
        );

        verify(pointsTransactionRepository, never()).saveAll(any());
    }

    @Test
    void rejectsEventWithoutVkChat() {
        Event event = event(Event.EventStatus.COMPLETED);
        event.setVkPeerId(null);
        when(eventRepository.findByIdForUpdate(10L))
                .thenReturn(Optional.of(event));

        assertThrows(
                ResourceConflictException.class,
                () -> eventService.awardEventPoints(10L, List.of())
        );

        verify(pointsTransactionRepository, never()).saveAll(any());
    }

    @Test
    void rejectsUserWhoIsNotParticipant() {
        Event event = event(Event.EventStatus.COMPLETED);
        EventParticipant participant = participant(event, 1L);

        when(eventRepository.findByIdForUpdate(10L))
                .thenReturn(Optional.of(event));
        when(eventParticipantRepository.findAllByEventId(10L))
                .thenReturn(List.of(participant));

        assertThrows(
                ResourceConflictException.class,
                () -> eventService.awardEventPoints(10L, List.of(2L))
        );

        verify(pointsTransactionRepository, never()).saveAll(any());
    }

    @Test
    void awardsOnlyAttendedParticipantsAndSendsVkMessageAfterCommit() {
        Event event = event(Event.EventStatus.COMPLETED);
        EventParticipant attended = participant(event, 1L);
        EventParticipant absent = participant(event, 2L);

        when(eventRepository.findByIdForUpdate(10L))
                .thenReturn(Optional.of(event));
        when(eventParticipantRepository.findAllByEventId(10L))
                .thenReturn(List.of(attended, absent));
        when(pointsTransactionRepository.sumAmountsByUserIds(any()))
                .thenReturn(List.<Object[]>of(new Object[]{1L, 20L}));

        eventService.awardEventPoints(10L, List.of(1L));

        assertNotNull(event.getPointsAwardedAt());
        assertTrue(attended.isAttended());
        assertFalse(absent.isAttended());

        verify(pointsTransactionRepository).saveAll(any());
        verify(pointsTransactionRepository).flush();

        for (TransactionSynchronization synchronization :
                TransactionSynchronizationManager.getSynchronizations()) {
            synchronization.afterCommit();
        }

        verify(vkBotClient).sendMessage(
                eq(123L),
                org.mockito.ArgumentMatchers.contains("Test event")
        );
    }

    @Test
    void rejectsRepeatedAward() {
        Event event = event(Event.EventStatus.COMPLETED);
        EventParticipant participant = participant(event, 1L);

        when(eventRepository.findByIdForUpdate(10L))
                .thenReturn(Optional.of(event));
        when(eventParticipantRepository.findAllByEventId(10L))
                .thenReturn(List.of(participant));
        when(pointsTransactionRepository.sumAmountsByUserIds(any()))
                .thenReturn(List.<Object[]>of(new Object[]{1L, 20L}));

        eventService.awardEventPoints(10L, List.of(1L));

        assertThrows(
                ResourceConflictException.class,
                () -> eventService.awardEventPoints(10L, List.of(1L))
        );

        verify(pointsTransactionRepository).saveAll(any());
    }

    private Event event(Event.EventStatus status) {
        Event event = new Event();
        event.setTitle("Test event");
        event.setDurationHours(2.0);
        event.setVkPeerId(123L);
        event.setStatus(status);
        return event;
    }

    private EventParticipant participant(Event event, Long userId) {
        User user = mock(User.class);
        when(user.getId()).thenReturn(userId);
        when(user.getEmail()).thenReturn("user" + userId + "@tpu.ru");
        return new EventParticipant(event, user);
    }
}
