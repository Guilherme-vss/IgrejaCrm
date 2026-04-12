package com.portifolio.repository;

import com.portifolio.model.ChurchEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface ChurchEventRepository extends JpaRepository<ChurchEvent, Long> {
    List<ChurchEvent> findByStartAtAfterOrderByStartAtAsc(LocalDateTime from);
}
