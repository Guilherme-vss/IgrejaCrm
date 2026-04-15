package com.portifolio.controller;

import com.portifolio.dto.PublicCellInterestRequest;
import com.portifolio.dto.PublicChurchVisitRequest;
import com.portifolio.dto.PublicShirtOrderRequest;
import com.portifolio.dto.PublicSiteHitRequest;
import com.portifolio.model.CellInterestLead;
import com.portifolio.model.ChurchVisitLog;
import com.portifolio.model.ShirtOrderLead;
import com.portifolio.model.SiteAccessLog;
import com.portifolio.repository.CellInterestLeadRepository;
import com.portifolio.repository.ChurchVisitLogRepository;
import com.portifolio.repository.ShirtOrderLeadRepository;
import com.portifolio.repository.SiteAccessLogRepository;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/public")
public class PublicEngagementController {

    private final SiteAccessLogRepository siteHits;
    private final ChurchVisitLogRepository visits;
    private final CellInterestLeadRepository cellLeads;
    private final ShirtOrderLeadRepository shirtOrders;

    public PublicEngagementController(
            SiteAccessLogRepository siteHits,
            ChurchVisitLogRepository visits,
            CellInterestLeadRepository cellLeads,
            ShirtOrderLeadRepository shirtOrders) {
        this.siteHits = siteHits;
        this.visits = visits;
        this.cellLeads = cellLeads;
        this.shirtOrders = shirtOrders;
    }

    @PostMapping("/site-hit")
    public ResponseEntity<Void> siteHit(@RequestBody(required = false) PublicSiteHitRequest body) {
        SiteAccessLog log = new SiteAccessLog();
        if (body != null && body.getSessionKey() != null && !body.getSessionKey().isBlank()) {
            log.setSessionKey(body.getSessionKey().trim());
        }
        siteHits.save(log);
        return ResponseEntity.accepted().build();
    }

    @PostMapping("/church-visit")
    public ResponseEntity<Void> churchVisit(@Valid @RequestBody PublicChurchVisitRequest body) {
        ChurchVisitLog v = new ChurchVisitLog();
        v.setVisitorName(body.getVisitorName() != null ? body.getVisitorName().trim() : null);
        v.setVisitDate(body.getVisitDate());
        v.setNotes(body.getNotes() != null ? body.getNotes().trim() : null);
        visits.save(v);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/cell-interest")
    public ResponseEntity<Void> cellInterest(@Valid @RequestBody PublicCellInterestRequest body) {
        CellInterestLead c = new CellInterestLead();
        c.setNome(body.getNome().trim());
        c.setEmail(body.getEmail().trim().toLowerCase());
        c.setTelefone(body.getTelefone() != null ? body.getTelefone().trim() : null);
        c.setMensagem(body.getMensagem() != null ? body.getMensagem().trim() : null);
        cellLeads.save(c);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/shirt-order")
    public ResponseEntity<?> shirtOrder(@Valid @RequestBody PublicShirtOrderRequest body) {
        ShirtOrderLead s = new ShirtOrderLead();
        s.setNome(body.getNome().trim());
        s.setEmail(body.getEmail().trim().toLowerCase());
        s.setTelefone(body.getTelefone() != null ? body.getTelefone().trim() : null);
        s.setDetails(body.getDetails() != null ? body.getDetails().trim() : null);
        shirtOrders.save(s);
        return ResponseEntity.ok(java.util.Map.of("message", "Pedido registrado. A secretaria entrará em contacto."));
    }
}
