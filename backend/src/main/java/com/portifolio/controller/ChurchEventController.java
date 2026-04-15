package com.portifolio.controller;

import com.portifolio.model.ChurchEvent;
import com.portifolio.repository.ChurchEventRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/events")
public class ChurchEventController {

    private final ChurchEventRepository repository;

    public ChurchEventController(ChurchEventRepository repository) {
        this.repository = repository;
    }

    private static boolean hasAuthority(Authentication auth, String... candidates) {
        if (auth == null || auth.getAuthorities() == null) {
            return false;
        }
        for (GrantedAuthority ga : auth.getAuthorities()) {
            String a = ga.getAuthority();
            if (a == null) {
                continue;
            }
            for (String c : candidates) {
                if (c != null && c.equalsIgnoreCase(a)) {
                    return true;
                }
            }
        }
        return false;
    }

    @GetMapping
    public List<ChurchEvent> listUpcoming() {
        return repository.findByStartAtAfterAndApprovedTrueOrderByStartAtAsc(LocalDateTime.now().minusDays(1));
    }

    /** Eventos aprovados num mês (calendário), para montar linhas de culto na secretaria. */
    @GetMapping("/month")
    public ResponseEntity<?> listMonth(@RequestParam int year, @RequestParam int month) {
        if (month < 1 || month > 12 || year < 2000 || year > 2100) {
            return ResponseEntity.badRequest().body(Map.of("message", "Ano ou mês inválido."));
        }
        LocalDateTime from = LocalDateTime.of(year, month, 1, 0, 0);
        LocalDateTime to = from.plusMonths(1);
        return ResponseEntity.ok(repository.findByStartAtGreaterThanEqualAndStartAtLessThanAndApprovedTrueOrderByStartAtAsc(from, to));
    }

    @GetMapping("/pending")
    public List<ChurchEvent> listPending() {
        return repository.findByApprovedFalseOrderByStartAtAsc();
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody ChurchEvent body) {
        if (body == null || body.getTitle() == null || body.getTitle().trim().isEmpty() || body.getStartAt() == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Título e data inicial são obrigatórios."));
        }
        ChurchEvent e = new ChurchEvent();
        e.setTitle(body.getTitle());
        e.setDescription(body.getDescription());
        e.setStartAt(body.getStartAt());
        e.setEndAt(body.getEndAt());
        e.setLocation(body.getLocation());
        e.setClassification(body.getClassification() == null || body.getClassification().isBlank() ? "LOCAL" : body.getClassification());
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        boolean autoApprove = hasAuthority(auth, "ADMIN", "ROLE_ADMIN", "SECRETARIA");
        e.setApproved(autoApprove);
        ChurchEvent saved = repository.save(e);
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/{id}/approve")
    public ResponseEntity<?> approve(@PathVariable Long id) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        boolean canApprove = hasAuthority(auth, "ADMIN", "ROLE_ADMIN", "SECRETARIA");
        if (!canApprove) {
            return ResponseEntity.status(403).body(Map.of("message", "Apenas Secretaria ou Admin podem aprovar eventos."));
        }
        return repository.findById(id)
                .map(e -> {
                    e.setApproved(true);
                    repository.save(e);
                    return ResponseEntity.ok(e);
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
