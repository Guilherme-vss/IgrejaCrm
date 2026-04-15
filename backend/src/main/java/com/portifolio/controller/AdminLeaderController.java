package com.portifolio.controller;

import com.portifolio.dto.LeaderAdminUpdateRequest;
import com.portifolio.model.Leader;
import com.portifolio.repository.LeaderRepository;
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

@RestController
@RequestMapping("/api/admin/leaders")
public class AdminLeaderController {

    private final LeaderRepository leaderRepository;

    public AdminLeaderController(LeaderRepository leaderRepository) {
        this.leaderRepository = leaderRepository;
    }

    private void requireAdmin() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        boolean admin = auth.getAuthorities().stream()
                .anyMatch(a -> {
                    String u = a.getAuthority() == null ? "" : a.getAuthority().trim().toUpperCase(java.util.Locale.ROOT);
                    return "ROLE_ADMIN".equals(u) || "ADMIN".equals(u);
                });
        if (!admin) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Apenas administradores.");
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<Leader> update(@PathVariable Long id, @Valid @RequestBody LeaderAdminUpdateRequest body) {
        requireAdmin();
        Leader leader = leaderRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Líder não encontrado."));
        if (body.getDepartment() != null && !body.getDepartment().isBlank()) {
            leader.setDepartment(body.getDepartment().trim());
        }
        if (body.getName() != null && !body.getName().isBlank()) {
            leader.setName(body.getName().trim());
        }
        if (body.getRoleTitle() != null) {
            leader.setRoleTitle(body.getRoleTitle().trim().isEmpty() ? null : body.getRoleTitle().trim());
        }
        if (body.getPhotoUrl() != null) {
            leader.setPhotoUrl(body.getPhotoUrl().trim().isEmpty() ? null : body.getPhotoUrl().trim());
        }
        if (body.getSortOrder() != null) {
            leader.setSortOrder(body.getSortOrder());
        }
        return ResponseEntity.ok(leaderRepository.save(leader));
    }
}
