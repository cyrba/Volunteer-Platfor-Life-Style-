package com.tpu.volunteer.repository;

import com.tpu.volunteer.entity.PointsTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PointsTransactionRepository extends JpaRepository<PointsTransaction, Long> {

    List<PointsTransaction> findAllByUserId(Long userId);

    List<PointsTransaction> findAllByEventId(Long eventId);

    boolean existsByEventIdAndUserId(Long eventId, Long userId);

    void deleteAllByEventId(Long eventId);

    List<PointsTransaction> findTop4ByUserIdOrderByCreatedAtDesc(Long userId);

    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM PointsTransaction p WHERE p.user.id = :userId")
    Long sumAmountByUserId(@Param("userId") Long userId);

    void deleteByEventIdAndUserId(Long eventId, Long id);

}