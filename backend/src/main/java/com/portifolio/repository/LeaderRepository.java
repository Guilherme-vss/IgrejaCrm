package com.portifolio.repository;

import com.portifolio.model.Leader;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LeaderRepository extends JpaRepository<Leader, Long> {
    List<Leader> findAllByOrderBySortOrderAscDepartmentAsc();
}
