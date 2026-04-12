package com.portifolio.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.portifolio.model.ScheduleChatMessage;

@Repository
public interface ScheduleChatMessageRepository extends JpaRepository<ScheduleChatMessage, Long> {
    List<ScheduleChatMessage> findByServiceDateOrderByCreatedAtAsc(LocalDate serviceDate);
}

