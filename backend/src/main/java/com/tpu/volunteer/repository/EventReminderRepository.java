package com.tpu.volunteer.repository;

import com.tpu.volunteer.entity.EventParticipant;
import com.tpu.volunteer.entity.EventReminder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EventReminderRepository extends JpaRepository<EventReminder, Long> {

    boolean existsByEventIdAndUserId(Long eventId, Long userId);
    List<EventParticipant> findAllByEventId(Long eventId);
}