package com.portifolio.repository;

import com.portifolio.model.GivingRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface GivingRecordRepository extends JpaRepository<GivingRecord, Long> {

    List<GivingRecord> findByCreatedAtAfterOrderByCreatedAtDesc(LocalDateTime since);

    @Query("SELECT COALESCE(SUM(g.quantity), 0) FROM GivingRecord g WHERE g.kind = :kind AND g.createdAt >= :since")
    long sumQuantityByKindSince(@Param("kind") String kind, @Param("since") LocalDateTime since);

    @Query("SELECT COALESCE(SUM(g.quantity), 0) FROM GivingRecord g WHERE g.kind = :kind")
    long sumQuantityByKindAll(@Param("kind") String kind);
}
