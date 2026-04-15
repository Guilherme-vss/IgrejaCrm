package com.portifolio.repository;

import com.portifolio.model.ChurchEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface ChurchEventRepository extends JpaRepository<ChurchEvent, Long> {
    List<ChurchEvent> findByStartAtAfterAndApprovedTrueOrderByStartAtAsc(LocalDateTime from);

    List<ChurchEvent> findByApprovedFalseOrderByStartAtAsc();

    List<ChurchEvent> findByStartAtGreaterThanEqualAndStartAtLessThanAndApprovedTrueOrderByStartAtAsc(
            LocalDateTime fromInclusive,
            LocalDateTime toExclusive
    );
}
