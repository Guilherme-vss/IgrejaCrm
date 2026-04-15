package com.portifolio.repository;

import com.portifolio.model.ChurchVisitLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;

public interface ChurchVisitLogRepository extends JpaRepository<ChurchVisitLog, Long> {

    long countByCreatedAtAfter(LocalDateTime since);
}
