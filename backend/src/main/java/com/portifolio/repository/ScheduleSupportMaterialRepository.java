package com.portifolio.repository;

import com.portifolio.model.ScheduleSupportMaterial;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface ScheduleSupportMaterialRepository extends JpaRepository<ScheduleSupportMaterial, Long> {
    List<ScheduleSupportMaterial> findByServiceDateAndMinistryGroupKeyOrderByCreatedAtDesc(LocalDate serviceDate, String ministryGroupKey);
}
