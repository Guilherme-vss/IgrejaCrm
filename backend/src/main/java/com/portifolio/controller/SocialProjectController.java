package com.portifolio.controller;

import com.portifolio.model.SocialProject;
import com.portifolio.repository.SocialProjectRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/social")
public class SocialProjectController {

    private final SocialProjectRepository repository;

    public SocialProjectController(SocialProjectRepository repository) {
        this.repository = repository;
    }

    @GetMapping("/projects")
    public List<SocialProject> listAll() {
        return repository.findAll();
    }
}
