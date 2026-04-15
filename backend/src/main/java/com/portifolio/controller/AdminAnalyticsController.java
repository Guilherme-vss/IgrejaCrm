package com.portifolio.controller;

import com.portifolio.repository.CellInterestLeadRepository;
import com.portifolio.repository.ChurchVisitLogRepository;
import com.portifolio.repository.SiteAccessLogRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/analytics")
public class AdminAnalyticsController {

    private final SiteAccessLogRepository siteHits;
    private final ChurchVisitLogRepository visits;
    private final CellInterestLeadRepository cellLeads;

    public AdminAnalyticsController(
            SiteAccessLogRepository siteHits,
            ChurchVisitLogRepository visits,
            CellInterestLeadRepository cellLeads) {
        this.siteHits = siteHits;
        this.visits = visits;
        this.cellLeads = cellLeads;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<Map<String, Object>> dashboard(@RequestParam(defaultValue = "30") int days) {
        requireAdmin();
        int d = Math.min(365, Math.max(1, days));
        LocalDateTime since = LocalDateTime.now().minusDays(d);

        long totalHits = siteHits.countByCreatedAtAfter(since);
        long distinctSessions = siteHits.countDistinctSessionKeySince(since);
        long churchVisits = visits.countByCreatedAtAfter(since);
        long cellInterests = cellLeads.countByCreatedAtAfter(since);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("periodDays", d);
        out.put("siteHitsTotal", totalHits);
        out.put("siteHitsDistinctSessions", distinctSessions);
        out.put("churchVisitRegistrations", churchVisits);
        out.put("cellInterestLeads", cellInterests);
        return ResponseEntity.ok(out);
    }

    private void requireAdmin() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        boolean admin = auth.getAuthorities().stream()
                .anyMatch(a -> {
                    String u = a.getAuthority() == null ? "" : a.getAuthority().trim().toUpperCase();
                    return "ROLE_ADMIN".equals(u) || "ADMIN".equals(u);
                });
        if (!admin) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Apenas administradores.");
        }
    }
}
