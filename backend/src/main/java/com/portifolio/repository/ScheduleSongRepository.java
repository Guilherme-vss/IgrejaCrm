package com.portifolio.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.portifolio.model.ScheduleSong;

@Repository
public interface ScheduleSongRepository extends JpaRepository<ScheduleSong, Long> {
    List<ScheduleSong> findByServiceDateOrderByCreatedAtAsc(LocalDate serviceDate);
    boolean existsByServiceDateAndTitleIgnoreCaseAndVersionIgnoreCase(LocalDate serviceDate, String title, String version);
    boolean existsByServiceDateAndTitleIgnoreCaseAndVersionIgnoreCaseAndIdNot(
            LocalDate serviceDate,
            String title,
            String version,
            Long id
    );
}
