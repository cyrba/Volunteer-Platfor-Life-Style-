package com.tpu.volunteer.repository;

import com.tpu.volunteer.entity.EventParticipant;
import com.tpu.volunteer.entity.User;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface EventParticipantRepository extends JpaRepository<EventParticipant, Long> {
    boolean existsByEventIdAndUserId(Long eventId, Long userId);

    long countByEventId(Long eventId);
    Optional<EventParticipant> findByEventIdAndUserId(Long eventId, Long userId);
    @Query("""
    SELECT ep.event.id, COUNT(ep.id)
    FROM EventParticipant ep
    GROUP BY ep.event.id
    """)
    List<Object[]> countParticipantsByEvents();
    @Query("""
    SELECT ep.event.id, COUNT(ep.id)
    FROM EventParticipant ep
    WHERE ep.event.id IN :eventIds
    GROUP BY ep.event.id
    """)
    List<Object[]> countParticipantsByEventIds(@Param("eventIds") Collection<Long> eventIds);
    @EntityGraph(attributePaths = {"user", "event"})
    List<EventParticipant> findAllByEventIdIn(Collection<Long> eventIds);


    @EntityGraph(attributePaths = "event")
    List<EventParticipant> findAllByUserId(Long userId);
    @EntityGraph(attributePaths = "user")
    List<EventParticipant> findAllByEventIdOrderByRegisteredAtAsc(Long eventId);
    void deleteByEventIdAndUserId(Long eventId, Long userId);
    void deleteAllByEventId(Long eventId);

    @EntityGraph(attributePaths = "user")
    List<EventParticipant> findAllByEventId(Long eventId);

}