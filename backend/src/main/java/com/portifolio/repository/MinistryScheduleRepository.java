package com.portifolio.repository;

import com.portifolio.model.MinistrySchedule;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface MinistryScheduleRepository extends JpaRepository<MinistrySchedule, Long> {
    List<MinistrySchedule> findByServiceDateGreaterThanEqualOrderByServiceDateAsc(LocalDate from);

    List<MinistrySchedule> findByServiceDateBetweenOrderByServiceDateAscIdAsc(LocalDate startInclusive, LocalDate endInclusive);

    boolean existsByServiceDateAndPersonNameIgnoreCaseAndRoleTitleIgnoreCase(LocalDate serviceDate, String personName, String roleTitle);

    List<MinistrySchedule> findByServiceDateOrderByIdAsc(LocalDate serviceDate);
}
