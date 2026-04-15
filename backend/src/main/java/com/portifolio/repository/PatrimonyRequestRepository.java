package com.portifolio.repository;

import com.portifolio.model.PatrimonyRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PatrimonyRequestRepository extends JpaRepository<PatrimonyRequest, Long> {

    List<PatrimonyRequest> findAllByOrderByCreatedAtDesc();
}
