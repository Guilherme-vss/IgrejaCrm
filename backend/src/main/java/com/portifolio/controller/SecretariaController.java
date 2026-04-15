package com.portifolio.controller;

import com.portifolio.model.CellInterestLead;
import com.portifolio.model.MinistrySchedule;
import com.portifolio.model.MissionCultBrief;
import com.portifolio.model.ShirtOrderLead;
import com.portifolio.model.SocialProject;
import com.portifolio.model.User;
import com.portifolio.repository.CellInterestLeadRepository;
import com.portifolio.repository.MinistryScheduleRepository;
import com.portifolio.repository.MissionCultBriefRepository;
import com.portifolio.repository.ShirtOrderLeadRepository;
import com.portifolio.repository.SocialProjectRepository;
import com.portifolio.repository.UserRepository;
import com.portifolio.util.SecretariaAccess;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.text.Normalizer;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@RestController
@RequestMapping("/api/secretaria")
public class SecretariaController {

    private static final List<String> ALLOWED_MINISTRIES = List.of(
            "Mídia", "Louvor", "Dança", "Salinhas das Crianças", "Diaconato", "Pregação", "Geral"
    );

    private final UserRepository userRepository;
    private final CellInterestLeadRepository cellInterestLeadRepository;
    private final ShirtOrderLeadRepository shirtOrderLeadRepository;
    private final SocialProjectRepository socialProjectRepository;
    private final MinistryScheduleRepository ministryScheduleRepository;
    private final MissionCultBriefRepository missionCultBriefRepository;

    public SecretariaController(
            UserRepository userRepository,
            CellInterestLeadRepository cellInterestLeadRepository,
            ShirtOrderLeadRepository shirtOrderLeadRepository,
            SocialProjectRepository socialProjectRepository,
            MinistryScheduleRepository ministryScheduleRepository,
            MissionCultBriefRepository missionCultBriefRepository
    ) {
        this.userRepository = userRepository;
        this.cellInterestLeadRepository = cellInterestLeadRepository;
        this.shirtOrderLeadRepository = shirtOrderLeadRepository;
        this.socialProjectRepository = socialProjectRepository;
        this.ministryScheduleRepository = ministryScheduleRepository;
        this.missionCultBriefRepository = missionCultBriefRepository;
    }

    private User requireSecretariaUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        String email = auth.getName();
        Optional<User> u = userRepository.findByEmailIgnoreCase(email == null ? "" : email.trim());
        if (u.isEmpty() || !SecretariaAccess.canAccess(u.get())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Acesso restrito à secretaria ou administração.");
        }
        return u.get();
    }

    @GetMapping("/overview")
    public Map<String, Object> overview() {
        requireSecretariaUser();
        long cells = cellInterestLeadRepository.count();
        long shirts = shirtOrderLeadRepository.count();
        long social = socialProjectRepository.count();
        List<CellInterestLead> recentCells = cellInterestLeadRepository.findTop200ByOrderByCreatedAtDesc().stream()
                .limit(5)
                .toList();
        List<ShirtOrderLead> recentShirts = shirtOrderLeadRepository.findTop200ByOrderByCreatedAtDesc().stream()
                .limit(5)
                .toList();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("cellInterestsTotal", cells);
        out.put("shirtOrdersTotal", shirts);
        out.put("socialProjectsTotal", social);
        out.put("recentCellInterests", recentCells.stream().map(this::cellRow).toList());
        out.put("recentShirtOrders", recentShirts.stream().map(this::shirtRow).toList());
        return out;
    }

    @GetMapping("/cell-interests")
    public List<Map<String, Object>> listCellInterests() {
        requireSecretariaUser();
        return cellInterestLeadRepository.findTop200ByOrderByCreatedAtDesc().stream()
                .map(this::cellRow)
                .toList();
    }

    @GetMapping("/shirt-orders")
    public List<Map<String, Object>> listShirtOrders() {
        requireSecretariaUser();
        return shirtOrderLeadRepository.findTop200ByOrderByCreatedAtDesc().stream()
                .map(this::shirtRow)
                .toList();
    }

    @PutMapping("/mission-brief")
    public ResponseEntity<?> upsertMissionBrief(@RequestBody Map<String, Object> body) {
        requireSecretariaUser();
        if (body == null || body.get("missionDate") == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "missionDate (AAAA-MM-DD) é obrigatório."));
        }
        LocalDate missionDate;
        try {
            missionDate = LocalDate.parse(String.valueOf(body.get("missionDate")).trim());
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Data inválida."));
        }
        String theme = str(body.get("theme"), 400);
        String dressCode = str(body.get("dressCode"), 400);
        String leaderInfo = str(body.get("leaderInfo"), 800);

        MissionCultBrief row = missionCultBriefRepository.findByMissionDate(missionDate).orElseGet(MissionCultBrief::new);
        row.setMissionDate(missionDate);
        row.setTheme(theme);
        row.setDressCode(dressCode);
        row.setLeaderInfo(leaderInfo);
        row.setUpdatedAt(LocalDateTime.now());
        missionCultBriefRepository.save(row);
        return ResponseEntity.ok(Map.of("message", "Informações de missões salvas.", "id", row.getId()));
    }

    @PostMapping("/cult-program/bulk")
    public ResponseEntity<?> bulkCultProgram(@RequestBody Map<String, Object> body) {
        requireSecretariaUser();
        if (body == null || !(body.get("slots") instanceof List<?> rawList)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Envie { \"slots\": [ ... ] } com data, horário, ministério e nome do culto."));
        }
        int created = 0;
        int skipped = 0;
        List<String> errors = new ArrayList<>();
        for (Object o : rawList) {
            if (!(o instanceof Map<?, ?> m)) {
                continue;
            }
            @SuppressWarnings("unchecked")
            Map<String, Object> slot = (Map<String, Object>) m;
            LocalDate d;
            try {
                d = LocalDate.parse(String.valueOf(slot.getOrDefault("serviceDate", "")).trim());
            } catch (Exception e) {
                errors.add("Data inválida num item.");
                continue;
            }
            String timeLabel = str(slot.get("timeLabel"), 80);
            if (timeLabel == null || timeLabel.isBlank()) {
                timeLabel = "Horário a definir";
            }
            String cultTitle = str(slot.get("cultTitle"), 120);
            if (cultTitle == null || cultTitle.isBlank()) {
                cultTitle = "Culto";
            }
            String ministryName = str(slot.get("ministryName"), 120);
            if (ministryName == null || ministryName.isBlank()) {
                ministryName = "Geral";
            }
            if (!ALLOWED_MINISTRIES.contains(ministryName)) {
                boolean ok = false;
                for (String al : ALLOWED_MINISTRIES) {
                    if (al.equalsIgnoreCase(ministryName)) {
                        ministryName = al;
                        ok = true;
                        break;
                    }
                }
                if (!ok) {
                    errors.add("Ministério não reconhecido: " + ministryName);
                    continue;
                }
            }
            String roleTitle = "Prog. secretaria · " + cultTitle + " · " + timeLabel;
            if (roleTitle.length() > 120) {
                roleTitle = roleTitle.substring(0, 120);
            }
            String personName = "(A preencher pela liderança)";
            if (ministryScheduleRepository.existsByServiceDateAndPersonNameIgnoreCaseAndRoleTitleIgnoreCase(
                    d, personName, roleTitle
            )) {
                skipped++;
                continue;
            }
            MinistrySchedule s = new MinistrySchedule();
            s.setServiceDate(d);
            s.setServiceName(cultTitle.length() > 120 ? cultTitle.substring(0, 120) : cultTitle);
            s.setMinistryName(ministryName);
            s.setPersonName(personName);
            s.setRoleTitle(roleTitle);
            s.setConfirmed(false);
            s.setDeclined(false);
            ministryScheduleRepository.save(s);
            created++;
        }
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("created", created);
        res.put("skippedDuplicates", skipped);
        if (!errors.isEmpty()) {
            res.put("warnings", errors);
        }
        res.put("message", "Linhas de programação inseridas na escala. As lideranças podem substituir \"(A preencher pela liderança)\" pelos nomes reais.");
        return ResponseEntity.ok(res);
    }

    /**
     * Grava células da matriz mensal (vários ministérios). Não permite a mesma pessoa em dois papéis no mesmo dia
     * (nem no pedido nem somando com a escala já gravada). Salinha das crianças: no máximo 2 pessoas por culto.
     */
    @PostMapping("/schedule-matrix")
    public ResponseEntity<?> postScheduleMatrix(@RequestBody Map<String, Object> body) {
        requireSecretariaUser();
        if (body == null || !(body.get("assignments") instanceof List<?> rawList)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Envie { \"assignments\": [ { serviceDate, serviceName, ministryName, roleTitle, personName } ] }."));
        }
        List<Map<String, Object>> rows = new ArrayList<>();
        for (Object o : rawList) {
            if (!(o instanceof Map<?, ?> m)) {
                continue;
            }
            @SuppressWarnings("unchecked")
            Map<String, Object> row = (Map<String, Object>) m;
            rows.add(row);
        }
        List<PendingAssignment> pending = new ArrayList<>();
        for (Map<String, Object> row : rows) {
            LocalDate d;
            try {
                d = LocalDate.parse(String.valueOf(row.getOrDefault("serviceDate", "")).trim());
            } catch (Exception e) {
                return ResponseEntity.badRequest().body(Map.of("message", "Data inválida numa linha: " + row.get("serviceDate")));
            }
            String serviceName = str(row.get("serviceName"), 120);
            if (serviceName == null || serviceName.isBlank()) {
                serviceName = "Culto";
            }
            String ministryName = str(row.get("ministryName"), 120);
            if (ministryName == null || ministryName.isBlank()) {
                ministryName = "Geral";
            }
            if (!ALLOWED_MINISTRIES.contains(ministryName)) {
                boolean ok = false;
                for (String al : ALLOWED_MINISTRIES) {
                    if (al.equalsIgnoreCase(ministryName)) {
                        ministryName = al;
                        ok = true;
                        break;
                    }
                }
                if (!ok) {
                    return ResponseEntity.badRequest().body(Map.of("message", "Ministério não reconhecido: " + ministryName));
                }
            }
            String roleTitle = str(row.get("roleTitle"), 120);
            if (roleTitle == null || roleTitle.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Função (roleTitle) obrigatória em cada linha."));
            }
            String personName = str(row.get("personName"), 120);
            if (personName == null || personName.isBlank() || isPlaceholderPerson(personName)) {
                continue;
            }
            pending.add(new PendingAssignment(d, serviceName, ministryName, roleTitle, personName));
        }
        if (pending.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Nenhuma célula com nome preenchido para guardar."));
        }

        Set<LocalDate> dates = new HashSet<>();
        for (PendingAssignment p : pending) {
            dates.add(p.serviceDate);
        }
        List<MinistrySchedule> existing = new ArrayList<>();
        for (LocalDate d : dates) {
            existing.addAll(ministryScheduleRepository.findByServiceDateOrderByIdAsc(d));
        }

        String conflict = findPersonDayConflict(pending, existing);
        if (conflict != null) {
            return ResponseEntity.status(409).body(Map.of("message", conflict));
        }

        String kidsErr = validateKidsRoomLimit(pending, existing);
        if (kidsErr != null) {
            return ResponseEntity.status(409).body(Map.of("message", kidsErr));
        }

        int created = 0;
        int skipped = 0;
        for (PendingAssignment p : pending) {
            if (ministryScheduleRepository.existsByServiceDateAndPersonNameIgnoreCaseAndRoleTitleIgnoreCase(
                    p.serviceDate, p.personName, p.roleTitle
            )) {
                skipped++;
                continue;
            }
            MinistrySchedule s = new MinistrySchedule();
            s.setServiceDate(p.serviceDate);
            s.setServiceName(p.serviceName);
            s.setMinistryName(p.ministryName);
            s.setPersonName(p.personName);
            s.setRoleTitle(p.roleTitle);
            s.setConfirmed(false);
            s.setDeclined(false);
            ministryScheduleRepository.save(s);
            created++;
        }
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("created", created);
        res.put("skippedDuplicates", skipped);
        res.put("message", "Escala atualizada a partir da matriz.");
        return ResponseEntity.ok(res);
    }

    private static String findPersonDayConflict(List<PendingAssignment> pending, List<MinistrySchedule> existing) {
        Map<String, Set<String>> rolesByDayPerson = new HashMap<>();
        for (MinistrySchedule ex : existing) {
            if (isPlaceholderPerson(ex.getPersonName())) {
                continue;
            }
            String key = ex.getServiceDate() + "|" + normalizePersonKey(ex.getPersonName());
            if (key.endsWith("|")) {
                continue;
            }
            rolesByDayPerson
                    .computeIfAbsent(key, k -> new HashSet<>())
                    .add(ex.getRoleTitle() == null ? "" : ex.getRoleTitle().trim().toLowerCase(Locale.ROOT));
        }
        for (PendingAssignment p : pending) {
            String key = p.serviceDate + "|" + normalizePersonKey(p.personName);
            if (key.endsWith("|")) {
                continue;
            }
            Set<String> roles = rolesByDayPerson.computeIfAbsent(key, k -> new HashSet<>());
            roles.add(p.roleTitle.trim().toLowerCase(Locale.ROOT));
            if (roles.size() > 1) {
                return "A pessoa \"" + p.personName + "\" não pode estar em dois lugares no mesmo dia (" + p.serviceDate
                        + "). Ajuste a matriz ou a escala já gravada.";
            }
        }
        return null;
    }

    private static String validateKidsRoomLimit(List<PendingAssignment> pending, List<MinistrySchedule> existing) {
        Map<LocalDate, Integer> counts = new HashMap<>();
        for (MinistrySchedule ex : existing) {
            if (isKidsMinistry(ex.getMinistryName()) && !isPlaceholderPerson(ex.getPersonName())) {
                counts.merge(ex.getServiceDate(), 1, Integer::sum);
            }
        }
        for (PendingAssignment p : pending) {
            if (isKidsMinistry(p.ministryName)) {
                counts.merge(p.serviceDate, 1, Integer::sum);
            }
        }
        for (Map.Entry<LocalDate, Integer> e : counts.entrySet()) {
            if (e.getValue() > 2) {
                return "No dia " + e.getKey() + " a escala das Salinhas das Crianças ultrapassa 2 pessoas (regra do sistema). Reduza ou ajuste as linhas.";
            }
        }
        return null;
    }

    private static boolean isKidsMinistry(String ministryName) {
        if (ministryName == null) {
            return false;
        }
        String n = ministryName.toLowerCase(Locale.ROOT);
        return n.contains("salinha") || n.contains("crianc");
    }

    private static boolean isPlaceholderPerson(String name) {
        if (name == null) {
            return true;
        }
        String n = name.trim().toLowerCase(Locale.ROOT);
        if (n.isEmpty()) {
            return true;
        }
        return n.startsWith("(a preencher")
                || n.contains("a definir")
                || n.equals("—")
                || n.equals("-")
                || n.equals("...");
    }

    private static String normalizePersonKey(String name) {
        if (name == null) {
            return "";
        }
        String t = Normalizer.normalize(name.trim().toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "");
        t = t.replaceAll("[^a-z0-9ç\\s]", " ");
        t = t.replaceAll("\\s+", " ").trim();
        return t;
    }

    private record PendingAssignment(
            LocalDate serviceDate,
            String serviceName,
            String ministryName,
            String roleTitle,
            String personName
    ) {
    }

    private static String str(Object v, int max) {
        if (v == null) {
            return null;
        }
        String s = String.valueOf(v).trim();
        if (s.isEmpty()) {
            return null;
        }
        return s.length() > max ? s.substring(0, max) : s;
    }

    private Map<String, Object> cellRow(CellInterestLead c) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", c.getId());
        m.put("nome", c.getNome());
        m.put("email", c.getEmail());
        m.put("telefone", c.getTelefone());
        m.put("mensagem", c.getMensagem());
        m.put("createdAt", c.getCreatedAt());
        return m;
    }

    private Map<String, Object> shirtRow(ShirtOrderLead s) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", s.getId());
        m.put("nome", s.getNome());
        m.put("email", s.getEmail());
        m.put("telefone", s.getTelefone());
        m.put("details", s.getDetails());
        m.put("createdAt", s.getCreatedAt());
        return m;
    }

    @PostMapping("/social-projects")
    public ResponseEntity<?> createSocialProject(@RequestBody SocialProject body) {
        requireSecretariaUser();
        if (body == null || body.getTitle() == null || body.getTitle().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Título é obrigatório."));
        }
        SocialProject p = new SocialProject();
        p.setTitle(body.getTitle().trim());
        p.setDescription(body.getDescription() == null ? null : body.getDescription().trim());
        p.setEventDate(body.getEventDate());
        p.setImageUrl(body.getImageUrl() == null ? null : body.getImageUrl().trim());
        return ResponseEntity.ok(socialProjectRepository.save(p));
    }

    @PutMapping("/social-projects/{id}")
    public ResponseEntity<?> updateSocialProject(@PathVariable Long id, @RequestBody SocialProject body) {
        requireSecretariaUser();
        return socialProjectRepository.findById(id)
                .map(existing -> {
                    if (body.getTitle() != null && !body.getTitle().isBlank()) {
                        existing.setTitle(body.getTitle().trim());
                    }
                    if (body.getDescription() != null) {
                        existing.setDescription(body.getDescription().trim());
                    }
                    if (body.getEventDate() != null) {
                        existing.setEventDate(body.getEventDate());
                    }
                    if (body.getImageUrl() != null) {
                        existing.setImageUrl(body.getImageUrl().trim());
                    }
                    return ResponseEntity.ok(socialProjectRepository.save(existing));
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
