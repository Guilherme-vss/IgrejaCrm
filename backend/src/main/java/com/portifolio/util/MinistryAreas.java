package com.portifolio.util;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Códigos de área/ministério persistidos em {@code User.areas} (CSV) e expostos na API.
 */
public final class MinistryAreas {

    public static final Set<String> ALLOWED_CODES = Set.of(
            "MIN_MIDIA",
            "MIN_LOUVOR",
            "MIN_DANCA",
            "MIN_JUNIKIDS",
            "CDL_SECRETARIA");

    private MinistryAreas() {
    }

    public static List<String> parseFromCsv(String raw) {
        if (raw == null || raw.isBlank()) {
            return List.of();
        }
        String[] parts = raw.split(",");
        LinkedHashSet<String> uniq = new LinkedHashSet<>();
        for (String p : parts) {
            String v = p == null ? "" : p.trim();
            if (!v.isEmpty() && ALLOWED_CODES.contains(v)) {
                uniq.add(v);
            }
        }
        return new ArrayList<>(uniq);
    }

    /**
     * Filtra e serializa áreas válidas para o campo {@code areas} (CSV ou null se vazio).
     */
    public static String toCsvOrNull(List<String> areas) {
        if (areas == null || areas.isEmpty()) {
            return null;
        }
        LinkedHashSet<String> uniq = new LinkedHashSet<>();
        for (String s : areas) {
            String t = s == null ? "" : s.trim();
            if (!t.isEmpty() && ALLOWED_CODES.contains(t)) {
                uniq.add(t);
            }
        }
        if (uniq.isEmpty()) {
            return null;
        }
        return String.join(",", uniq);
    }
}
