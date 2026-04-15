package com.portifolio.repository;

import com.portifolio.model.ShirtOrderLead;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ShirtOrderLeadRepository extends JpaRepository<ShirtOrderLead, Long> {

    List<ShirtOrderLead> findTop200ByOrderByCreatedAtDesc();
}
