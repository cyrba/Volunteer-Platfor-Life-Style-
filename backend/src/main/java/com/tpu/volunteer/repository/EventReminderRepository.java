package com.tpu.volunteer.repository;

import com.tpu.volunteer.entity.EventParticipant;
import com.tpu.volunteer.entity.EventReminder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Set;

public interface EventReminderRepository extends JpaRepository<EventReminder, Long> {

    boolean existsByEventIdAndUserId(Long eventId, Long userId);
    void deleteAllByEventId(Long eventId);
    void deleteByEventIdAndUserId(Long eventId, Long userId);
    @Query("""
    SELECT r.user.id
    FROM EventReminder r
    WHERE r.event.id = :eventId
    """)
    Set<Long> findRemindedUserIds(@Param("eventId") Long eventId);
    @Query("""
    SELECT r.event.id, r.user.id
    FROM EventReminder r
    WHERE r.event.id IN :eventIds
    """)
    List<Object[]> findRemindedUserIdsByEventIds(
            @Param("eventIds") Collection<Long> eventIds
    );
    

}