package com.portifolio.util;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Cargos adicionais do usuário (além do {@link com.portifolio.model.User#getRole() principal}),
 * persistidos em CSV.
 */
public final class UserExtraRoles {

    private static final Set<String> ALLOWED = LeadershipRoleCatalog.allAssignableRoleKeys();

    private UserExtraRoles() {
    }

    public static List<String> parseFromCsv(String raw) {
        if (raw == null || raw.isBlank()) {
            return List.of();
        }
        LinkedHashSet<String> uniq = new LinkedHashSet<>();
        for (String p : raw.split(",")) {
            String v = p == null ? "" : p.trim();
            if (!v.isEmpty() && ALLOWED.contains(v)) {
                uniq.add(v);
            }
        }
        return new ArrayList<>(uniq);
    }

    public static String toCsvOrNull(List<String> roles) {
        if (roles == null || roles.isEmpty()) {
            return null;
        }
        LinkedHashSet<String> uniq = new LinkedHashSet<>();
        for (String s : roles) {
            String t = s == null ? "" : s.trim();
            if (!t.isEmpty() && ALLOWED.contains(t)) {
                uniq.add(t);
            }
        }
        if (uniq.isEmpty()) {
            return null;
        }
        return String.join(",", uniq);
    }

    /** Filtra e mantém ordem: apenas chaves reconhecidas. */
    public static List<String> normalizeOrdered(List<String> input) {
        if (input == null || input.isEmpty()) {
            return List.of();
        }
        LinkedHashSet<String> uniq = new LinkedHashSet<>();
        for (String s : input) {
            String t = s == null ? "" : s.trim();
            if (!t.isEmpty() && ALLOWED.contains(t)) {
                uniq.add(t);
            }
        }
        return new ArrayList<>(uniq);
    }
}
