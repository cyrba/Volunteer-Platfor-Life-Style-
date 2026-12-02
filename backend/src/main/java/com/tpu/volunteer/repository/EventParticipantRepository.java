package com.tpu.volunteer.repository;

import com.tpu.volunteer.entity.EventParticipant;
import com.tpu.volunteer.entity.User;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EventParticipantRepository extends JpaRepository<EventParticipant, Long> {
    boolean existsByEventIdAndUserId(Long eventId, Long userId);

    long countByEventId(Long eventId);
    Optional<EventParticipant> findByEventIdAndUserId(Long eventId, Long userId);

    List<EventParticipant> findAllByUserId(Long userId);
    List<EventParticipant> findAllByEventIdOrderByRegisteredAtAsc(Long eventId);
    void deleteByEventIdAndUserId(Long eventId, Long userId);
    void deleteAllByEventId(Long eventId);

    @EntityGraph(attributePaths = "user")
    List<EventParticipant> findAllByEventId(Long eventId);
}