package com.portifolio.util;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Roles reconhecidas para diretório de líderes (placeholders e rótulos).
 * Exclui MEMBER e perfis de administrador.
 */
public final class LeadershipRoleCatalog {

    private LeadershipRoleCatalog() {
    }

    /** Uma entrada por role: ordem estável para seed e exibição. */
    public static List<String> allDirectoryRoles() {
        return List.of(
                "PASTORES",
                "SECRETARIA",
                "VICE_PRESIDENTE",
                "LIDER_DIACONATO",
                "DIRETOR_PATRIMONIO",
                "TESOUREIRO",
                "LIDER_LOUVOR",
                "LIDER_MIDIA",
                "LIDER_JUNIKIDS",
                "lider_MinisterioDança",
                "LIDER_INTERCESSAO",
                "LIDER_JOVENS_ADOLESCENTES",
                "LIDER_CASAIS",
                "LIDER_CELULA_MISSOES",
                "LIDER_GRUPO_HOMENS",
                "LIDER_GRUPO_MULHERES",
                "LEADER");
    }

    public static String labelForRole(String role) {
        if (role == null || role.isBlank()) {
            return "Função";
        }
        String r = role.trim();
        return ROLE_LABELS.getOrDefault(r,
                ROLE_LABELS.entrySet().stream()
                        .filter(e -> e.getKey().equalsIgnoreCase(r))
                        .map(Map.Entry::getValue)
                        .findFirst()
                        .orElse(humanize(r)));
    }

    public static String placeholderDisplayName(String role) {
        return "Equipe · " + labelForRole(role);
    }

    /**
     * Nome fictício plausível para seed / demonstração (cadastro de usuário por função).
     */
    public static String realisticSeedPersonName(String role) {
        if (role == null || role.isBlank()) {
            return "Participante";
        }
        String r = role.trim();
        return switch (r) {
            case "PASTORES" -> "Pr. Roberto Mendonça";
            case "SECRETARIA" -> "Helena Martins";
            case "VICE_PRESIDENTE" -> "Fábio Augusto Ribeiro";
            case "LIDER_DIACONATO" -> "Ricardo Gomes";
            case "DIRETOR_PATRIMONIO" -> "Eduardo Nascimento";
            case "TESOUREIRO" -> "Camila Freitas";
            case "LIDER_LOUVOR" -> "André Vasconcelos";
            case "LIDER_MIDIA" -> "Renata Cristina Oliveira";
            case "LIDER_JUNIKIDS" -> "Letícia Barbosa";
            case "lider_MinisterioDança" -> "Bruno Cardoso";
            case "LIDER_INTERCESSAO" -> "Patrícia Regina Pires";
            case "LIDER_JOVENS_ADOLESCENTES" -> "Felipe Araújo";
            case "LIDER_CASAIS" -> "Daniela Sales";
            case "LIDER_CELULA_MISSOES" -> "Paulo Duarte";
            case "LIDER_GRUPO_HOMENS" -> "Marcos Antônio Lopes";
            case "LIDER_GRUPO_MULHERES" -> "Adriana Moura";
            case "LEADER" -> "Juliano Carvalho";
            default -> humanize(r);
        };
    }

    /**
     * Áreas de ministério sugeridas para o cadastro placeholder (CSV válido em {@link MinistryAreas}).
     */
    public static String suggestedAreasCsv(String role) {
        if (role == null) {
            return null;
        }
        String r = role.trim();
        return switch (r) {
            case "LIDER_LOUVOR" -> "MIN_LOUVOR";
            case "LIDER_MIDIA" -> "MIN_MIDIA";
            case "LIDER_JUNIKIDS" -> "MIN_JUNIKIDS";
            case "lider_MinisterioDança" -> "MIN_DANCA";
            case "SECRETARIA" -> "CDL_SECRETARIA";
            case "LEADER" -> "MIN_LOUVOR,MIN_MIDIA";
            case "LIDER_INTERCESSAO", "LIDER_CELULA_MISSOES" -> "MIN_LOUVOR";
            case "LIDER_GRUPO_HOMENS", "LIDER_GRUPO_MULHERES", "LIDER_CASAIS", "LIDER_JOVENS_ADOLESCENTES" ->
                    "MIN_LOUVOR,MIN_JUNIKIDS";
            default -> null;
        };
    }

    public static String placeholderEmail(String role) {
        String ascii = Normalizer.normalize(role.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replace('_', '.')
                .replaceAll("[^a-z0-9.]+", ".")
                .replaceAll("^\\.+|\\.+$", "");
        String slug = ascii.isEmpty() ? "perfil" : ascii;
        return "dir.placeholder." + slug + "@igreja.local";
    }

    private static String humanize(String role) {
        String s = role.replace('_', ' ').trim();
        if (s.isEmpty()) {
            return role;
        }
        return s.substring(0, 1).toUpperCase(Locale.ROOT) + s.substring(1).toLowerCase(Locale.ROOT);
    }

    private static final Map<String, String> ROLE_LABELS = new LinkedHashMap<>();

    static {
        ROLE_LABELS.put("PASTORES", "Pastores");
        ROLE_LABELS.put("SECRETARIA", "Secretaria");
        ROLE_LABELS.put("VICE_PRESIDENTE", "Vice-presidente");
        ROLE_LABELS.put("LIDER_DIACONATO", "Líder de diaconato");
        ROLE_LABELS.put("DIRETOR_PATRIMONIO", "Diretor de patrimônio");
        ROLE_LABELS.put("TESOUREIRO", "Tesoureiro(a)");
        ROLE_LABELS.put("LIDER_LOUVOR", "Líder de louvor");
        ROLE_LABELS.put("LIDER_MIDIA", "Líder de mídia");
        ROLE_LABELS.put("LIDER_JUNIKIDS", "Líder Junikids");
        ROLE_LABELS.put("lider_MinisterioDança", "Líder · Ministério de dança");
        ROLE_LABELS.put("LIDER_INTERCESSAO", "Líder de intercessão");
        ROLE_LABELS.put("LIDER_JOVENS_ADOLESCENTES", "Líder de jovens e adolescentes");
        ROLE_LABELS.put("LIDER_CASAIS", "Líder de casais");
        ROLE_LABELS.put("LIDER_CELULA_MISSOES", "Líder · Célula de missões");
        ROLE_LABELS.put("LIDER_GRUPO_HOMENS", "Líder · Grupo de homens");
        ROLE_LABELS.put("LIDER_GRUPO_MULHERES", "Líder · Grupo de mulheres");
        ROLE_LABELS.put("LEADER", "Líder de ministério");
        ROLE_LABELS.put("ADMIN", "Administrador(a)");
        ROLE_LABELS.put("ROLE_ADMIN", "Administrador(a)");
        ROLE_LABELS.put("MEMBER", "Membro");
    }

    public static Map<String, String> allLabelsUnmodifiable() {
        return Map.copyOf(ROLE_LABELS);
    }

    /** Chaves de cargo aceitas em cadastro / JWT (inclui membro e admin). */
    public static Set<String> allAssignableRoleKeys() {
        return Collections.unmodifiableSet(new LinkedHashSet<>(ROLE_LABELS.keySet()));
    }

    public static List<String> labelsForAreaCodes(List<String> codes) {
        List<String> out = new ArrayList<>();
        for (String c : codes) {
            if (c == null || c.isBlank()) {
                continue;
            }
            out.add(switch (c.trim()) {
                case "MIN_MIDIA" -> "Mídia";
                case "MIN_LOUVOR" -> "Louvor";
                case "MIN_DANCA" -> "Dança";
                case "MIN_JUNIKIDS" -> "Junikids";
                case "CDL_SECRETARIA" -> "Secretaria (CDL)";
                default -> c.trim();
            });
        }
        return out;
    }
}
