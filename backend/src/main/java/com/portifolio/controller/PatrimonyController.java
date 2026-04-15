package com.portifolio.controller;

import com.portifolio.dto.PatrimonyItemRequest;
import com.portifolio.dto.PatrimonyRequestCreate;
import com.portifolio.dto.PatrimonyStatusPatch;
import com.portifolio.model.ChurchAssetItem;
import com.portifolio.model.PatrimonyRequest;
import com.portifolio.model.User;
import com.portifolio.repository.ChurchAssetItemRepository;
import com.portifolio.repository.PatrimonyRequestRepository;
import com.portifolio.service.PatrimonyInventoryPdfService;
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

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/patrimony")
public class PatrimonyController {

    private static final Set<String> STATUSES = Set.of(
            PatrimonyRequest.STATUS_OPEN,
            PatrimonyRequest.STATUS_REVIEW,
            PatrimonyRequest.STATUS_DONE,
            PatrimonyRequest.STATUS_CANCELLED
    );

    private final ChurchAssetItemRepository items;
    private final PatrimonyRequestRepository requests;
    private final UserService userService;
    private final PatrimonyInventoryPdfService patrimonyInventoryPdfService;

    public PatrimonyController(
            ChurchAssetItemRepository items,
            PatrimonyRequestRepository requests,
            UserService userService,
            PatrimonyInventoryPdfService patrimonyInventoryPdfService) {
        this.items = items;
        this.requests = requests;
        this.userService = userService;
        this.patrimonyInventoryPdfService = patrimonyInventoryPdfService;
    }

    /** PDF só do inventário (itens cadastrados); não inclui requisições/pedidos. */
    @GetMapping("/inventory/pdf")
    public ResponseEntity<byte[]> downloadInventoryPdf() {
        requirePatrimonyOrAdmin();
        byte[] pdf = patrimonyInventoryPdfService.build();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"patrimonio-inventario.pdf\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }

    /** Lista mínima do inventário para vínculo em pedidos (qualquer usuário logado). */
    @GetMapping("/item-options")
    public List<Map<String, Object>> itemOptions() {
        requireAuthenticated();
        return items.findAll().stream()
                .sorted((a, b) -> {
                    String ca = a.getCategory() == null ? "" : a.getCategory();
                    String cb = b.getCategory() == null ? "" : b.getCategory();
                    int c = ca.compareToIgnoreCase(cb);
                    if (c != 0) return c;
                    return String.valueOf(a.getName()).compareToIgnoreCase(String.valueOf(b.getName()));
                })
                .map(this::itemOptionRow)
                .collect(Collectors.toList());
    }

    @GetMapping("/items")
    public List<Map<String, Object>> listItems() {
        requirePatrimonyOrAdmin();
        return items.findAll().stream().map(this::itemRow).collect(Collectors.toList());
    }

    @PostMapping("/items")
    public Map<String, Object> createItem(@Valid @RequestBody PatrimonyItemRequest body) {
        requirePatrimonyOrAdmin();
        ChurchAssetItem it = new ChurchAssetItem();
        applyItem(it, body);
        return itemRow(items.save(it));
    }

    @PutMapping("/items/{id}")
    public Map<String, Object> updateItem(@PathVariable Long id, @Valid @RequestBody PatrimonyItemRequest body) {
        requirePatrimonyOrAdmin();
        ChurchAssetItem it = items.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Item não encontrado."));
        applyItem(it, body);
        return itemRow(items.save(it));
    }

    @DeleteMapping("/items/{id}")
    public ResponseEntity<Void> deleteItem(@PathVariable Long id) {
        requirePatrimonyOrAdmin();
        if (!items.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        items.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/requests")
    public List<Map<String, Object>> listRequests() {
        requirePatrimonyOrAdmin();
        return requests.findAllByOrderByCreatedAtDesc().stream().map(this::requestRow).collect(Collectors.toList());
    }

    @PostMapping("/requests")
    public Map<String, Object> createRequest(Authentication auth, @Valid @RequestBody PatrimonyRequestCreate body) {
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        PatrimonyRequest r = new PatrimonyRequest();
        r.setTitle(body.getTitle().trim());
        r.setDescription(body.getDescription().trim());
        r.setCoMinistries(body.getCoMinistries() != null ? body.getCoMinistries().trim() : null);
        if (body.getLinkedItemId() != null) {
            ChurchAssetItem li = items.findById(body.getLinkedItemId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Item do inventário não encontrado."));
            r.setLinkedItem(li);
        } else {
            r.setLinkedItem(null);
        }
        r.setRequesterEmail(auth.getName());
        userService.findByEmail(auth.getName()).map(User::getNome).ifPresent(r::setRequesterName);
        return requestRow(requests.save(r));
    }

    @PatchMapping("/requests/{id}/status")
    public Map<String, Object> patchStatus(@PathVariable Long id, @Valid @RequestBody PatrimonyStatusPatch body) {
        requirePatrimonyOrAdmin();
        PatrimonyRequest r = requests.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        String st = body.getStatus() == null ? "" : body.getStatus().trim().toUpperCase(Locale.ROOT);
        if (!STATUSES.contains(st)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status inválido.");
        }
        r.setStatus(st);
        return requestRow(requests.save(r));
    }

    private void applyItem(ChurchAssetItem it, PatrimonyItemRequest body) {
        it.setName(body.getName().trim());
        it.setCategory(body.getCategory() != null ? body.getCategory().trim() : null);
        it.setQuantity(body.getQuantity());
        it.setLocation(body.getLocation() != null ? body.getLocation().trim() : null);
        it.setNotes(body.getNotes() != null ? body.getNotes().trim() : null);
    }

    private Map<String, Object> itemOptionRow(ChurchAssetItem it) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", it.getId());
        m.put("name", it.getName());
        m.put("category", it.getCategory());
        m.put("quantity", it.getQuantity());
        return m;
    }

    private Map<String, Object> itemRow(ChurchAssetItem it) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", it.getId());
        m.put("name", it.getName());
        m.put("category", it.getCategory());
        m.put("quantity", it.getQuantity());
        m.put("location", it.getLocation());
        m.put("notes", it.getNotes());
        m.put("createdAt", it.getCreatedAt());
        m.put("updatedAt", it.getUpdatedAt());
        return m;
    }

    private Map<String, Object> requestRow(PatrimonyRequest r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("title", r.getTitle());
        m.put("description", r.getDescription());
        m.put("coMinistries", r.getCoMinistries());
        m.put("status", r.getStatus());
        m.put("requesterName", r.getRequesterName());
        m.put("requesterEmail", r.getRequesterEmail());
        m.put("createdAt", r.getCreatedAt());
        ChurchAssetItem li = r.getLinkedItem();
        m.put("linkedItemId", li == null ? null : li.getId());
        m.put("linkedItemName", li == null ? null : li.getName());
        m.put("linkedItemCategory", li == null ? null : li.getCategory());
        m.put("linkedItemQuantity", li == null ? null : li.getQuantity());
        return m;
    }

    private void requireAuthenticated() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
    }

    private void requirePatrimonyOrAdmin() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        boolean ok = auth.getAuthorities().stream().anyMatch(a -> {
            String u = a.getAuthority() == null ? "" : a.getAuthority().trim().toUpperCase(Locale.ROOT);
            return "ROLE_ADMIN".equals(u) || "ADMIN".equals(u) || "DIRETOR_PATRIMONIO".equals(u);
        });
        if (!ok) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acesso restrito à diretoria de patrimônio.");
        }
    }
}
