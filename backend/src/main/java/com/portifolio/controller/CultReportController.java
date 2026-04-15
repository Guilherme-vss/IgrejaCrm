package com.portifolio.controller;

import com.portifolio.dto.CultReportCreateRequest;
import com.portifolio.dto.CultTitheLineRequest;
import com.portifolio.dto.CultTreasuryDateRequest;
import com.portifolio.dto.CultTreasuryUpdateRequest;
import com.portifolio.model.CultServiceReport;
import com.portifolio.model.CultTitheLine;
import com.portifolio.model.User;
import com.portifolio.repository.CultServiceReportRepository;
import com.portifolio.service.CultReportPdfService;
import com.portifolio.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/cult-reports")
public class CultReportController {

    private final CultServiceReportRepository reports;
    private final UserService userService;
    private final CultReportPdfService cultReportPdfService;

    public CultReportController(
            CultServiceReportRepository reports, UserService userService, CultReportPdfService cultReportPdfService) {
        this.reports = reports;
        this.userService = userService;
        this.cultReportPdfService = cultReportPdfService;
    }

    @GetMapping
    public List<Map<String, Object>> list() {
        requireView();
        return reports.findTop60ByOrderByCultDateDescCreatedAtDesc().stream()
                .map(this::toSummaryRow)
                .collect(Collectors.toList());
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> downloadPdf(@PathVariable Long id) {
        requireView();
        CultServiceReport r = reports.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        byte[] pdf = cultReportPdfService.build(r);
        String safe =
                "relatorio-culto-"
                        + (r.getCultDate() != null ? r.getCultDate().toString() : "id-" + id)
                        + ".pdf";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + safe + "\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }

    @GetMapping("/{id}")
    public Map<String, Object> getOne(@PathVariable Long id) {
        requireView();
        CultServiceReport r = reports.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        return toDetailRow(r);
    }

    @PostMapping
    public Map<String, Object> create(Authentication auth, @Valid @RequestBody CultReportCreateRequest body) {
        requireDiaconateOrAdmin();
        CultServiceReport r = reports.findFirstByCultDateOrderByCreatedAtDesc(body.getCultDate()).orElseGet(CultServiceReport::new);
        if (r.getId() == null) {
            r.setCultDate(body.getCultDate());
        }
        r.setPastorsPresent(trimOrNull(body.getPastorsPresent()));
        r.setAdults(body.getAdults());
        r.setChildren(body.getChildren());
        r.setVisitors(body.getVisitors());
        r.setTotalAttendees(body.getTotalAttendees());
        r.setPreacher(trimOrNull(body.getPreacher()));
        r.setSpiritBaptisms(body.getSpiritBaptisms());
        r.setConversions(body.getConversions());
        r.setChildrenPresented(body.getChildrenPresented());
        r.setWaterBaptisms(body.getWaterBaptisms());
        r.setDeaconsPresent(trimOrNull(body.getDeaconsPresent()));
        fillDiaconateMeta(auth, r);
        CultServiceReport saved = reports.save(r);
        return toDetailRow(saved);
    }

    /**
     * Abre o lançamento do tesoureiro para a data: reutiliza o relatório do culto se existir, senão cria registro mínimo
     * (a ser completado depois pelo diaconato, se necessário).
     */
    @PostMapping("/open-for-date")
    public Map<String, Object> openForTreasuryDate(@Valid @RequestBody CultTreasuryDateRequest body) {
        requireTreasurerOrAdmin();
        LocalDate d = body.getCultDate();
        CultServiceReport r = reports.findFirstByCultDateOrderByCreatedAtDesc(d).orElseGet(() -> {
            CultServiceReport created = new CultServiceReport();
            created.setCultDate(d);
            return reports.save(created);
        });
        return toDetailRow(reports.findById(r.getId()).orElseThrow());
    }

    @PatchMapping("/{id}/treasury")
    public Map<String, Object> updateTreasury(
            Authentication auth,
            @PathVariable Long id,
            @Valid @RequestBody CultTreasuryUpdateRequest body) {
        requireTreasurerOrAdmin();
        CultServiceReport r = reports.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (body.getOfferingCash() != null) {
            r.setOfferingCash(body.getOfferingCash());
        }
        if (body.getOfferingPix() != null) {
            r.setOfferingPix(body.getOfferingPix());
        }
        if (body.getOfferingCard() != null) {
            r.setOfferingCard(body.getOfferingCard());
        }
        if (body.getOfferingTotal() != null) {
            r.setOfferingTotal(body.getOfferingTotal());
        }
        if (body.getOfferingTotalConfirmed() != null) {
            r.setOfferingTotalConfirmed(body.getOfferingTotalConfirmed());
        }
        r.setTreasuryUpdatedAt(LocalDateTime.now());
        r.setTreasuryFilledByEmail(auth != null ? auth.getName() : null);
        return toDetailRow(reports.save(r));
    }

    @PostMapping("/{id}/tithes")
    public Map<String, Object> addTithe(@PathVariable Long id, @Valid @RequestBody CultTitheLineRequest body) {
        requireTreasurerOrAdmin();
        CultServiceReport r = reports.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        CultTitheLine line = new CultTitheLine();
        line.setReport(r);
        line.setPersonName(body.getPersonName().trim());
        line.setAmount(body.getAmount());
        line.setPaymentCash(Boolean.TRUE.equals(body.getPaymentCash()));
        r.getTithes().add(line);
        reports.save(r);
        return toDetailRow(reports.findById(id).orElseThrow());
    }

    private static String trimOrNull(String s) {
        if (s == null) {
            return null;
        }
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }

    private void fillDiaconateMeta(Authentication auth, CultServiceReport r) {
        if (auth == null) {
            return;
        }
        r.setFilledByEmail(auth.getName());
        userService.findByEmail(auth.getName()).map(User::getNome).ifPresent(r::setFilledByName);
    }

    private Map<String, Object> toSummaryRow(CultServiceReport r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("cultDate", r.getCultDate());
        m.put("filledByName", r.getFilledByName());
        m.put("filledByEmail", r.getFilledByEmail());
        m.put("preacher", r.getPreacher());
        m.put("totalAttendees", r.getTotalAttendees());
        m.put("treasuryComplete", r.getOfferingTotal() != null || Boolean.TRUE.equals(r.getOfferingTotalConfirmed()));
        m.put("titheLinesCount", r.getTithes() == null ? 0 : r.getTithes().size());
        return m;
    }

    private Map<String, Object> toDetailRow(CultServiceReport r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("cultDate", r.getCultDate());
        m.put("createdAt", r.getCreatedAt());
        m.put("filledByName", r.getFilledByName());
        m.put("filledByEmail", r.getFilledByEmail());
        m.put("pastorsPresent", r.getPastorsPresent());
        m.put("adults", r.getAdults());
        m.put("children", r.getChildren());
        m.put("visitors", r.getVisitors());
        m.put("totalAttendees", r.getTotalAttendees());
        m.put("preacher", r.getPreacher());
        m.put("spiritBaptisms", r.getSpiritBaptisms());
        m.put("conversions", r.getConversions());
        m.put("childrenPresented", r.getChildrenPresented());
        m.put("waterBaptisms", r.getWaterBaptisms());
        m.put("deaconsPresent", r.getDeaconsPresent());
        m.put("offeringCash", r.getOfferingCash());
        m.put("offeringPix", r.getOfferingPix());
        m.put("offeringCard", r.getOfferingCard());
        m.put("offeringTotal", r.getOfferingTotal());
        m.put("offeringTotalConfirmed", r.getOfferingTotalConfirmed());
        m.put("treasuryUpdatedAt", r.getTreasuryUpdatedAt());
        m.put("treasuryFilledByEmail", r.getTreasuryFilledByEmail());
        List<Map<String, Object>> titheRows = new ArrayList<>();
        if (r.getTithes() != null) {
            for (CultTitheLine t : r.getTithes()) {
                Map<String, Object> tr = new LinkedHashMap<>();
                tr.put("id", t.getId());
                tr.put("personName", t.getPersonName());
                tr.put("amount", t.getAmount());
                tr.put("paymentCash", t.isPaymentCash());
                tr.put("createdAt", t.getCreatedAt());
                titheRows.add(tr);
            }
        }
        m.put("tithes", titheRows);
        return m;
    }

    private void requireView() {
        if (!hasAny("ROLE_ADMIN", "ADMIN", "LIDER_DIACONATO", "TESOUREIRO", "VICE_PRESIDENTE")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Sem permissão para relatórios de culto.");
        }
    }

    private void requireDiaconateOrAdmin() {
        if (!hasAny("ROLE_ADMIN", "ADMIN", "LIDER_DIACONATO")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Apenas diaconato ou administrador pode registrar o culto.");
        }
    }

    private void requireTreasurerOrAdmin() {
        if (!hasAny("ROLE_ADMIN", "ADMIN", "TESOUREIRO")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Apenas tesoureiro ou administrador pode lançar ofertas e dízimos.");
        }
    }

    private boolean hasAny(String... roles) {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        for (String need : roles) {
            String n = need.toUpperCase(Locale.ROOT);
            boolean ok = auth.getAuthorities().stream().anyMatch(a -> {
                String u = a.getAuthority() == null ? "" : a.getAuthority().trim().toUpperCase(Locale.ROOT);
                return n.equals(u);
            });
            if (ok) {
                return true;
            }
        }
        return false;
    }
}
