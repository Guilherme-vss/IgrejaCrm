package com.portifolio.controller;

import com.portifolio.model.CellGroup;
import com.portifolio.repository.CellGroupRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/cells")
public class CellGroupController {

    private final CellGroupRepository repository;

    public CellGroupController(CellGroupRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<CellGroup> listAll() {
        return repository.findAll();
    }
}
