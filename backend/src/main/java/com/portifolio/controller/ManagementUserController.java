package com.portifolio.controller;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.portifolio.model.User;
import com.portifolio.repository.UserRepository;
import com.portifolio.util.MinistryAreas;
import com.portifolio.util.UserExtraRoles;

import java.util.ArrayList;

/**
 * Lista de usuários para gestão. Prefixo dedicado para evitar conflito de roteamento
 * com outros recursos sob {@code /api/users}.
 */
@RestController
@RequestMapping("/api/management")
public class ManagementUserController {

    private final UserRepository userRepository;

    public ManagementUserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping("/users")
    public List<Map<String, Object>> listUsers() {
        return userRepository.findAll().stream()
                .sorted(Comparator.comparing(u -> u.getNome() != null ? u.getNome().toLowerCase() : ""))
                .map(this::toRow)
                .collect(Collectors.toList());
    }

    private Map<String, Object> toRow(User u) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", u.getId());
        map.put("nome", u.getNome());
        map.put("email", u.getEmail());
        map.put("role", u.getRole());
        List<String> extras = UserExtraRoles.parseFromCsv(u.getExtraRoles());
        map.put("extraRoles", extras);
        List<String> all = new ArrayList<>();
        if (u.getRole() != null && !u.getRole().isBlank()) {
            all.add(u.getRole().trim());
        }
        for (String e : extras) {
            if (!all.contains(e)) {
                all.add(e);
            }
        }
        map.put("roles", all);
        map.put("areas", MinistryAreas.parseFromCsv(u.getAreas()));
        map.put("photoUrl", u.getPhotoUrl());
        map.put("birthDate", u.getBirthDate() != null ? u.getBirthDate().toString() : null);
        return map;
    }
}
