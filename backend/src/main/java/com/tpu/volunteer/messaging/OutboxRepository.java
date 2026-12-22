package com.tpu.volunteer.messaging;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface OutboxRepository extends JpaRepository<OutboxMessage, UUID> {
    List<OutboxMessage> findTop50BySentAtIsNullOrderByCreatedAtAsc();

    /**
     * Удаляет только уже отправленные записи старше cutoff.
     * Явное условие {@code sentAt is not null} гарантирует, что неотправленные не удаляются никогда.
     */
    @Modifying
    @Transactional
    @Query("delete from OutboxMessage m where m.sentAt is not null and m.sentAt < :cutoff")
    long deleteSentBefore(@Param("cutoff") Instant cutoff);
}
