package com.portifolio.controller;

import com.portifolio.model.ChurchEvent;
import com.portifolio.repository.ChurchEventRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/events")
public class ChurchEventController {

    private final ChurchEventRepository repository;

    public ChurchEventController(ChurchEventRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<ChurchEvent> listUpcoming() {
        return repository.findByStartAtAfterOrderByStartAtAsc(LocalDateTime.now().minusDays(1));
    }
}
