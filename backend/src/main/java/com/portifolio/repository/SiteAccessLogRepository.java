package com.portifolio.repository;

import com.portifolio.model.SiteAccessLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;

public interface SiteAccessLogRepository extends JpaRepository<SiteAccessLog, Long> {

    long countByCreatedAtAfter(LocalDateTime since);

    @Query("SELECT COUNT(DISTINCT s.sessionKey) FROM SiteAccessLog s WHERE s.createdAt >= :since AND s.sessionKey IS NOT NULL AND TRIM(s.sessionKey) <> ''")
    long countDistinctSessionKeySince(@Param("since") LocalDateTime since);
}
