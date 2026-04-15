package com.portifolio.controller;

import com.portifolio.dto.AdminUserUpdateRequest;
import com.portifolio.model.User;
import com.portifolio.repository.UserRepository;
import com.portifolio.util.MinistryAreas;
import com.portifolio.util.UserExtraRoles;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {

    private final UserRepository userRepository;

    public AdminUserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    private void requireAdmin() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        boolean admin = auth.getAuthorities().stream().anyMatch(a -> isAdminAuthority(a.getAuthority()));
        if (!admin) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Apenas administradores.");
        }
    }

    private static boolean isAdminAuthority(String authority) {
        if (authority == null) {
            return false;
        }
        String u = authority.trim().toUpperCase(java.util.Locale.ROOT);
        return "ROLE_ADMIN".equals(u) || "ADMIN".equals(u);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Map<String, Object>> update(@PathVariable Long id, @Valid @RequestBody AdminUserUpdateRequest body) {
        requireAdmin();
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuário não encontrado."));
        applyProfile(user, body);
        applyRoles(user, body);
        user.setAreas(MinistryAreas.toCsvOrNull(body.getAreas()));
        User saved = userRepository.save(user);
        return ResponseEntity.ok(toRow(saved));
    }

    private void applyProfile(User user, AdminUserUpdateRequest body) {
        if (body.getNome() != null) {
            String n = body.getNome().trim();
            if (!n.isBlank()) {
                user.setNome(n);
            }
        }
        if (body.getPhotoUrl() != null) {
            String p = body.getPhotoUrl().trim();
            user.setPhotoUrl(p.isEmpty() ? null : p);
        }
        if (body.getBirthDate() != null) {
            user.setBirthDate(body.getBirthDate());
        }
    }

    private void applyRoles(User user, AdminUserUpdateRequest body) {
        List<String> fromList = body.getRoles();
        if (fromList != null && !fromList.isEmpty()) {
            List<String> norm = UserExtraRoles.normalizeOrdered(fromList);
            if (norm.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nenhum cargo válido na lista.");
            }
            user.setRole(norm.get(0));
            if (norm.size() > 1) {
                user.setExtraRoles(UserExtraRoles.toCsvOrNull(norm.subList(1, norm.size())));
            } else {
                user.setExtraRoles(null);
            }
            return;
        }
        if (body.getRole() != null && !body.getRole().isBlank()) {
            user.setRole(body.getRole().trim());
            user.setExtraRoles(null);
            return;
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o perfil (role) ou a lista roles.");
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
