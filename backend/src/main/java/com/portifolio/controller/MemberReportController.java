package com.portifolio.controller;

import com.portifolio.dto.ReportRequest;
import com.portifolio.model.MemberReport;
import com.portifolio.model.User;
import com.portifolio.repository.MemberReportRepository;
import com.portifolio.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/reports")
public class MemberReportController {

    private final MemberReportRepository reportRepository;
    private final UserService userService;

    public MemberReportController(MemberReportRepository reportRepository, UserService userService) {
        this.reportRepository = reportRepository;
        this.userService = userService;
    }

    @GetMapping("/mine")
    public ResponseEntity<?> mine(Authentication authentication) {
        String email = authentication != null ? authentication.getName() : null;
        if (email == null || "anonymousUser".equals(email)) {
            return ResponseEntity.status(401).build();
        }
        User user = userService.findByEmail(email).orElse(null);
        if (user == null) {
            return ResponseEntity.status(401).build();
        }
        List<MemberReport> list = reportRepository.findByUserOrderByCreatedAtDesc(user);
        return ResponseEntity.ok(list.stream().map(this::toRow).collect(Collectors.toList()));
    }

    @PostMapping
    public ResponseEntity<?> create(
            Authentication authentication,
            @Valid @RequestBody ReportRequest request) {
        String email = authentication != null ? authentication.getName() : null;
        if (email == null || "anonymousUser".equals(email)) {
            return ResponseEntity.status(401).build();
        }
        User user = userService.findByEmail(email).orElse(null);
        if (user == null) {
            return ResponseEntity.status(401).build();
        }
        MemberReport r = new MemberReport();
        r.setUser(user);
        r.setTitle(request.getTitle());
        r.setBody(request.getBody());
        MemberReport saved = reportRepository.save(r);
        return ResponseEntity.ok(toRow(saved));
    }

    private ReportRow toRow(MemberReport r) {
        return new ReportRow(
                r.getId(),
                r.getTitle(),
                r.getBody(),
                r.getUser().getNome(),
                r.getCreatedAt());
    }

    public record ReportRow(Long id, String title, String body, String authorName, java.time.LocalDateTime createdAt) {
    }
}
