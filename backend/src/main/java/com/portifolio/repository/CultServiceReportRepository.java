package com.portifolio.repository;

import com.portifolio.model.CultServiceReport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface CultServiceReportRepository extends JpaRepository<CultServiceReport, Long> {

    List<CultServiceReport> findTop60ByOrderByCultDateDescCreatedAtDesc();

    Optional<CultServiceReport> findFirstByCultDateOrderByCreatedAtDesc(LocalDate cultDate);
}
