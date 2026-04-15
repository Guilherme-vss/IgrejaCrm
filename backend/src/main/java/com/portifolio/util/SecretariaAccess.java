package com.portifolio.util;

import com.portifolio.model.User;

import java.util.Locale;

/**
 * Quem pode usar ferramentas da secretaria: admin, role SECRETARIA ou área CDL_SECRETARIA no cadastro.
 */
public final class SecretariaAccess {

    private SecretariaAccess() {
    }

    public static boolean canAccess(User u) {
        if (u == null) {
            return false;
        }
        String r = u.getRole() == null ? "" : u.getRole().trim().toUpperCase(Locale.ROOT);
        if ("ADMIN".equals(r) || "ROLE_ADMIN".equals(r)) {
            return true;
        }
        if ("SECRETARIA".equals(r)) {
            return true;
        }
        String areas = u.getAreas();
        if (areas == null || areas.isBlank()) {
            return false;
        }
        for (String part : areas.split(",")) {
            String t = part == null ? "" : part.trim();
            if ("CDL_SECRETARIA".equalsIgnoreCase(t)) {
                return true;
            }
        }
        return false;
    }
}
