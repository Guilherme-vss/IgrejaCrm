package com.portifolio.controller;

import com.portifolio.model.Leader;
import com.portifolio.model.User;
import com.portifolio.repository.LeaderRepository;
import com.portifolio.repository.UserRepository;
import com.portifolio.util.LeadershipRoleCatalog;
import com.portifolio.util.MinistryAreas;
import com.portifolio.util.UserExtraRoles;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/leaders")
public class LeaderController {

    private final LeaderRepository repository;
    private final UserRepository userRepository;

    public LeaderController(LeaderRepository repository, UserRepository userRepository) {
        this.repository = repository;
        this.userRepository = userRepository;
    }

    @GetMapping
    public List<Leader> listAll() {
        return repository.findAllByOrderBySortOrderAscDepartmentAsc();
    }

    /**
     * Todos os usuários com função de liderança (exceto membro e administradores),
     * com foto (ou avatar gerado), nome, função e texto sobre onde atuam.
     */
    @GetMapping("/by-roles")
    public List<Map<String, Object>> listByRoles() {
        return userRepository.findAll().stream()
                .filter(u -> isLeadershipRole(u.getRole()))
                .sorted(Comparator
                        .comparing((User u) -> departmentSortKey(departmentForRole(u.getRole())))
                        .thenComparing(u -> u.getNome() != null ? u.getNome().toLowerCase(Locale.ROOT) : ""))
                .map(this::userToDirectoryRow)
                .collect(Collectors.toList());
    }

    private boolean isLeadershipRole(String role) {
        if (role == null || role.isBlank()) {
            return false;
        }
        String r = role.trim();
        if ("MEMBER".equalsIgnoreCase(r)) {
            return false;
        }
        if ("ADMIN".equalsIgnoreCase(r) || "ROLE_ADMIN".equalsIgnoreCase(r)) {
            return false;
        }
        return true;
    }

    private Map<String, Object> userToDirectoryRow(User u) {
        String roleKey = u.getRole() == null ? "" : u.getRole().trim();
        String dept = departmentForRole(roleKey);
        String title = LeadershipRoleCatalog.labelForRole(roleKey);
        List<String> extraRoleKeys = UserExtraRoles.parseFromCsv(u.getExtraRoles());
        if (!extraRoleKeys.isEmpty()) {
            String more = extraRoleKeys.stream()
                    .map(LeadershipRoleCatalog::labelForRole)
                    .collect(Collectors.joining(" · "));
            title = title + " · " + more;
        }
        List<String> areaCodes = MinistryAreas.parseFromCsv(u.getAreas());
        List<String> areaLabels = LeadershipRoleCatalog.labelsForAreaCodes(areaCodes);
        String workSummary = buildWorkSummary(roleKey, areaLabels);

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", "user-" + u.getId());
        m.put("userId", u.getId());
        m.put("source", "ROLE");
        m.put("department", dept);
        m.put("name", u.getNome());
        m.put("roleTitle", title);
        m.put("workSummary", workSummary);
        m.put("areas", new ArrayList<>(areaCodes));
        m.put("photoUrl", resolvedPhotoUrl(u));
        return m;
    }

    private static String buildWorkSummary(String roleKey, List<String> areaLabels) {
        if (areaLabels != null && !areaLabels.isEmpty()) {
            return String.join(" · ", areaLabels);
        }
        String suggested = LeadershipRoleCatalog.suggestedAreasCsv(roleKey);
        if (suggested != null && !suggested.isBlank()) {
            List<String> codes = MinistryAreas.parseFromCsv(suggested);
            List<String> labs = LeadershipRoleCatalog.labelsForAreaCodes(codes);
            if (!labs.isEmpty()) {
                return String.join(" · ", labs);
            }
        }
        return "Atuação conforme a função na igreja.";
    }

    private static String resolvedPhotoUrl(User u) {
        if (u.getPhotoUrl() != null && !u.getPhotoUrl().isBlank()) {
            return u.getPhotoUrl().trim();
        }
        String name = u.getNome() != null && !u.getNome().isBlank() ? u.getNome() : "?";
        String enc = URLEncoder.encode(name, StandardCharsets.UTF_8);
        return "https://ui-avatars.com/api/?name=" + enc + "&size=256&background=1565C0&color=ffffff&bold=true";
    }

    private static int departmentSortKey(String dept) {
        return switch (dept) {
            case "Pastorado e ensino" -> 0;
            case "Diretoria e serviço" -> 1;
            case "Secretaria e eventos" -> 2;
            case "Liderança geral" -> 3;
            case "Ministérios" -> 4;
            case "Células, grupos e áreas" -> 5;
            default -> 9;
        };
    }

    private static String departmentForRole(String role) {
        if (role == null || role.isBlank()) {
            return "Equipe";
        }
        String r = role.trim();
        if ("PASTORES".equalsIgnoreCase(r)) {
            return "Pastorado e ensino";
        }
        if ("VICE_PRESIDENTE".equalsIgnoreCase(r)
                || "DIRETOR_PATRIMONIO".equalsIgnoreCase(r)
                || "TESOUREIRO".equalsIgnoreCase(r)) {
            return "Diretoria e serviço";
        }
        if ("SECRETARIA".equalsIgnoreCase(r)) {
            return "Secretaria e eventos";
        }
        if ("LEADER".equalsIgnoreCase(r)) {
            return "Liderança geral";
        }
        if (isMinistryLeaderRole(r)) {
            return "Ministérios";
        }
        if (r.toUpperCase(Locale.ROOT).startsWith("LIDER_") || r.startsWith("lider_")) {
            return "Células, grupos e áreas";
        }
        return "Equipe";
    }

    private static boolean isMinistryLeaderRole(String r) {
        if (r == null) {
            return false;
        }
        String u = r.trim();
        if ("LIDER_LOUVOR".equalsIgnoreCase(u) || "LIDER_MIDIA".equalsIgnoreCase(u) || "LIDER_JUNIKIDS".equalsIgnoreCase(u)) {
            return true;
        }
        return "lider_MinisterioDança".equals(u);
    }
}
