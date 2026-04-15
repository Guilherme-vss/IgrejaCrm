package com.portifolio.controller;

import com.portifolio.dto.GivingRecordRequest;
import com.portifolio.model.GivingRecord;
import com.portifolio.repository.GivingRecordRepository;
import com.portifolio.service.GivingRecordsPdfService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin/giving")
public class AdminGivingController {

    private static final Set<String> KINDS = Set.of(
            GivingRecord.KIND_CESTA,
            GivingRecord.KIND_COBERTOR,
            GivingRecord.KIND_DIZIMO,
            GivingRecord.KIND_OFERTA
    );

    private final GivingRecordRepository giving;
    private final GivingRecordsPdfService givingPdf;

    public AdminGivingController(GivingRecordRepository giving, GivingRecordsPdfService givingPdf) {
        this.giving = giving;
        this.givingPdf = givingPdf;
    }

    @GetMapping("/pdf")
    public ResponseEntity<byte[]> downloadPdf(@RequestParam(defaultValue = "120") int days) {
        requireAdmin();
        int d = Math.min(3650, Math.max(1, days));
        byte[] pdf = givingPdf.build(d);
        String name = "doacoes-administrativas-ultimos-" + d + "d.pdf";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + name + "\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }

    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> summary(@RequestParam(defaultValue = "3650") int days) {
        requireAdmin();
        int d = Math.min(3650, Math.max(1, days));
        LocalDateTime since = LocalDateTime.now().minusDays(d);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("periodDays", d);
        out.put("cestas", giving.sumQuantityByKindSince(GivingRecord.KIND_CESTA, since));
        out.put("cobertores", giving.sumQuantityByKindSince(GivingRecord.KIND_COBERTOR, since));
        out.put("dizimoPessoas", giving.sumQuantityByKindSince(GivingRecord.KIND_DIZIMO, since));
        out.put("ofertaPessoas", giving.sumQuantityByKindSince(GivingRecord.KIND_OFERTA, since));
        out.put("cestasTotalHistorico", giving.sumQuantityByKindAll(GivingRecord.KIND_CESTA));
        out.put("cobertoresTotalHistorico", giving.sumQuantityByKindAll(GivingRecord.KIND_COBERTOR));
        out.put("dizimoPessoasTotalHistorico", giving.sumQuantityByKindAll(GivingRecord.KIND_DIZIMO));
        out.put("ofertaPessoasTotalHistorico", giving.sumQuantityByKindAll(GivingRecord.KIND_OFERTA));
        return ResponseEntity.ok(out);
    }

    @GetMapping("/records")
    public ResponseEntity<List<Map<String, Object>>> records(@RequestParam(defaultValue = "120") int days) {
        requireAdmin();
        int d = Math.min(3650, Math.max(1, days));
        LocalDateTime since = LocalDateTime.now().minusDays(d);
        List<Map<String, Object>> rows = giving.findByCreatedAtAfterOrderByCreatedAtDesc(since).stream()
                .map(this::toRow)
                .collect(Collectors.toList());
        return ResponseEntity.ok(rows);
    }

    @PostMapping("/records")
    public ResponseEntity<Map<String, Object>> create(@Valid @RequestBody GivingRecordRequest body) {
        requireAdmin();
        String kind = body.getKind() == null ? "" : body.getKind().trim().toUpperCase();
        if (!KINDS.contains(kind)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tipo inválido. Use: CESTA, COBERTOR, DIZIMO, OFERTA.");
        }
        GivingRecord g = new GivingRecord();
        g.setKind(kind);
        g.setQuantity(body.getQuantity());
        g.setAmountReais(body.getAmountReais());
        g.setNotes(body.getNotes() != null ? body.getNotes().trim() : null);
        g.setServiceDate(body.getServiceDate());
        GivingRecord saved = giving.save(g);
        return ResponseEntity.ok(toRow(saved));
    }

    private Map<String, Object> toRow(GivingRecord g) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", g.getId());
        m.put("kind", g.getKind());
        m.put("quantity", g.getQuantity());
        m.put("amountReais", g.getAmountReais());
        m.put("notes", g.getNotes());
        m.put("serviceDate", g.getServiceDate());
        m.put("createdAt", g.getCreatedAt());
        return m;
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
