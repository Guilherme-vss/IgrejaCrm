package com.portifolio.controller;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.portifolio.repository.UserRepository;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserRepository userRepository;

    public UserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping("/birthdays")
    public List<Map<String, Object>> getBirthdays(@RequestParam int month) {
        return userRepository.findAll().stream()
                .filter(u -> u.getBirthDate() != null && u.getBirthDate().getMonthValue() == month)
                .map(u -> {
                    Map<String, Object> map = new java.util.HashMap<>();
                    map.put("nome", u.getNome());
                    map.put("day", u.getBirthDate().getDayOfMonth());
                    map.put("role", u.getRole());
                    return map;
                })
                .collect(Collectors.toList());
    }

    @GetMapping("/members")
    public List<Map<String, Object>> listMembers() {
        return userRepository.findAll().stream()
                .filter(u -> u.getNome() != null && !u.getNome().isBlank())
                .sorted(Comparator.comparing(u -> u.getNome().toLowerCase()))
                .map(u -> {
                    Map<String, Object> map = new java.util.HashMap<>();
                    map.put("id", u.getId());
                    map.put("nome", u.getNome());
                    map.put("role", u.getRole());
                    map.put("photoUrl", u.getPhotoUrl());
                    return map;
                })
                .collect(Collectors.toList());
    }

}
