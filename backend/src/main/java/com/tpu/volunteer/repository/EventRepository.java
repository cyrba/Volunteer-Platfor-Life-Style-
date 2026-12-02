package com.tpu.volunteer.repository;

import com.tpu.volunteer.entity.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface EventRepository extends JpaRepository<Event, Long> {
    List<Event> findAllByStatus(Event.EventStatus status);
    List<Event> findAllByOrderByDateTimeDesc();
    List<Event> findAllByStatusAndDateTimeBetween(
            Event.EventStatus status,
            LocalDateTime start,
            LocalDateTime end
    );
}