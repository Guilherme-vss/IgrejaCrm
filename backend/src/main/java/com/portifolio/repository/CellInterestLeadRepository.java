package com.portifolio.repository;

import com.portifolio.model.CellInterestLead;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface CellInterestLeadRepository extends JpaRepository<CellInterestLead, Long> {

    long countByCreatedAtAfter(LocalDateTime since);

    List<CellInterestLead> findTop200ByOrderByCreatedAtDesc();
}
