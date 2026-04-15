package com.portifolio.repository;

import com.portifolio.model.MissionCultBrief;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface MissionCultBriefRepository extends JpaRepository<MissionCultBrief, Long> {

    Optional<MissionCultBrief> findByMissionDate(LocalDate missionDate);

    List<MissionCultBrief> findByMissionDateGreaterThanEqualOrderByMissionDateAsc(LocalDate from);
}
