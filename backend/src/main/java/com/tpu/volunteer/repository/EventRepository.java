package com.tpu.volunteer.repository;

import com.tpu.volunteer.entity.Event;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface EventRepository extends JpaRepository<Event, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM Event e WHERE e.id = :id")
    Optional<Event> findByIdForUpdate(@Param("id") Long id);
    List<Event> findAllByStatus(Event.EventStatus status);
    List<Event> findAllByOrderByDateTimeDesc();
    List<Event> findAllByStatusAndDateTimeBetween(
            Event.EventStatus status,
            LocalDateTime start,
            LocalDateTime end
    );
    List<Event> findAllByStatusAndPointsAwardedAtIsNullAndVkPeerIdIsNotNullOrderByDateTimeDesc(
            Event.EventStatus status
    );
}