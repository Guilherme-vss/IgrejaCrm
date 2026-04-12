package com.portifolio.controller;

import com.portifolio.model.Leader;
import com.portifolio.repository.LeaderRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/leaders")
public class LeaderController {

    private final LeaderRepository repository;

    public LeaderController(LeaderRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<Leader> listAll() {
        return repository.findAllByOrderBySortOrderAscDepartmentAsc();
    }
}
