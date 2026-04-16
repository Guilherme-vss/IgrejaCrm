package com.portifolio.config;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.portifolio.model.BazaarClothingItem;
import com.portifolio.model.CellGroup;
import com.portifolio.model.CellInterestLead;
import com.portifolio.model.ChurchAssetItem;
import com.portifolio.model.ChurchShirtStockItem;
import com.portifolio.model.ChurchEvent;
import com.portifolio.model.ChurchVisitLog;
import com.portifolio.model.CultServiceReport;
import com.portifolio.model.CultTitheLine;
import com.portifolio.model.GivingRecord;
import com.portifolio.model.Leader;
import com.portifolio.model.MinistrySchedule;
import com.portifolio.model.ScheduleSong;
import com.portifolio.model.PatrimonyRequest;
import com.portifolio.model.SiteAccessLog;
import com.portifolio.model.SongLibraryItem;
import com.portifolio.model.SocialProject;
import com.portifolio.model.User;
import com.portifolio.repository.BazaarClothingItemRepository;
import com.portifolio.repository.CellGroupRepository;
import com.portifolio.repository.CellInterestLeadRepository;
import com.portifolio.repository.ChurchAssetItemRepository;
import com.portifolio.repository.ChurchShirtStockItemRepository;
import com.portifolio.repository.ChurchVisitLogRepository;
import com.portifolio.repository.ChurchEventRepository;
import com.portifolio.repository.CultServiceReportRepository;
import com.portifolio.repository.GivingRecordRepository;
import com.portifolio.repository.LeaderRepository;
import com.portifolio.repository.MinistryScheduleRepository;
import com.portifolio.repository.PatrimonyRequestRepository;
import com.portifolio.repository.ScheduleSongRepository;
import com.portifolio.repository.SiteAccessLogRepository;
import com.portifolio.repository.SongLibraryItemRepository;
import com.portifolio.repository.SocialProjectRepository;
import com.portifolio.repository.UserRepository;
import com.portifolio.util.LeadershipRoleCatalog;

@Component
public class DataSeeder implements CommandLineRunner {

    private final ChurchEventRepository events;
    private final MinistryScheduleRepository schedule;
    private final ScheduleSongRepository songs;
    private final LeaderRepository leaders;
    private final SocialProjectRepository social;
    private final CellGroupRepository cells;

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final SiteAccessLogRepository siteHits;
    private final ChurchVisitLogRepository visitLogs;
    private final CellInterestLeadRepository cellInterests;
    private final GivingRecordRepository givingRecords;
    private final ChurchAssetItemRepository patrimonyItems;
    private final PatrimonyRequestRepository patrimonyRequests;
    private final BazaarClothingItemRepository bazaarClothing;
    private final ChurchShirtStockItemRepository churchShirts;
    private final CultServiceReportRepository cultReports;
    private final SongLibraryItemRepository songLibraryItems;

    public DataSeeder(
            ChurchEventRepository events,
            MinistryScheduleRepository schedule,
            ScheduleSongRepository songs,
            SongLibraryItemRepository songLibraryItems,
            LeaderRepository leaders,
            SocialProjectRepository social,
            CellGroupRepository cells,
            UserRepository users,
            PasswordEncoder encoder,
            SiteAccessLogRepository siteHits,
            ChurchVisitLogRepository visitLogs,
            CellInterestLeadRepository cellInterests,
            GivingRecordRepository givingRecords,
            ChurchAssetItemRepository patrimonyItems,
            PatrimonyRequestRepository patrimonyRequests,
            BazaarClothingItemRepository bazaarClothing,
            ChurchShirtStockItemRepository churchShirts,
            CultServiceReportRepository cultReports) {
        this.events = events;
        this.schedule = schedule;
        this.songs = songs;
        this.songLibraryItems = songLibraryItems;
        this.leaders = leaders;
        this.social = social;
        this.cells = cells;
        this.users = users;
        this.encoder = encoder;
        this.siteHits = siteHits;
        this.visitLogs = visitLogs;
        this.cellInterests = cellInterests;
        this.givingRecords = givingRecords;
        this.patrimonyItems = patrimonyItems;
        this.patrimonyRequests = patrimonyRequests;
        this.bazaarClothing = bazaarClothing;
        this.churchShirts = churchShirts;
        this.cultReports = cultReports;
    }

    @Override
    public void run(String... args) {
        seedUsers();
        seedSongLibrary();
        seedEvents();
        seedSchedulesFromCultos();
        seedOtherData();
        seedEngagementPatrimonyGivingDemo();
    }

    private void seedSongLibrary() {
        if (songLibraryItems.count() > 0) {
            return;
        }
        LocalDateTime now = LocalDateTime.now().truncatedTo(ChronoUnit.SECONDS);
        List<SongLibraryItem> base = List.of(
                librarySong("Porque Ele Vive", "Harpa Cristã", "Original", "G", 76, "https://www.cifraclub.com.br/hinos-da-harpa-crista/porque-ele-vive/", now.minusDays(5)),
                librarySong("Grandioso És Tu", "Harpa Cristã", "Original", "C", 72, "https://www.cifraclub.com.br/hinos-da-harpa-crista/grandioso-es-tu/", now.minusDays(7)),
                librarySong("Rude Cruz", "Harpa Cristã", "Original", "D", 68, "https://www.cifraclub.com.br/hinos-da-harpa-crista/rude-cruz/", now.minusDays(10)),
                librarySong("Tu És Fiel, Senhor", "Harpa Cristã", "Original", "A", 74, "https://www.cifraclub.com.br/hinos-da-harpa-crista/tu-es-fiel-senhor/", now.minusDays(12)),
                librarySong("Alfa e Ômega", "Aline Barros", "Original", "E", 78, "https://www.cifraclub.com.br/aline-barros/alfa-e-omega/", now.minusDays(14)),
                librarySong("Santo Espírito", "Laura Souguellis", "Original", "G", 70, "https://www.cifraclub.com.br/laura-souguellis/santo-espirito/", now.minusDays(16)),
                librarySong("Aquieta Minh'alma", "Ministério Zoe", "Original", "F", 72, "https://www.cifraclub.com.br/ministerio-zoe/aquieta-minhalma/", now.minusDays(18)),
                librarySong("Deus de Promessas", "Toque no Altar", "Original", "A", 74, "https://www.cifraclub.com.br/toque-no-altar/deus-de-promessas/", now.minusDays(20)),
                librarySong("Ousado Amor", "Isaias Saad", "Original", "G", 72, "https://www.cifraclub.com.br/isaias-saad/ousado-amor/", now.minusDays(22)),
                librarySong("Bondade de Deus", "Isaias Saad", "Original", "D", 74, "https://www.cifraclub.com.br/isaias-saad/bondade-de-deus/", now.minusDays(24)),
                librarySong("Me Ama", "Diante do Trono", "Original", "E", 76, "https://www.cifraclub.com.br/diante-do-trono/me-ama/", now.minusDays(26)),
                librarySong("Aclame ao Senhor", "Diante do Trono", "Original", "C", 70, "https://www.cifraclub.com.br/diante-do-trono/aclame-ao-senhor/", now.minusDays(28)),
                librarySong("Rendido Estou", "Aline Barros", "Original", "G", 72, "https://www.cifraclub.com.br/aline-barros/rendido-estou/", now.minusDays(30)),
                librarySong("Eu Navegarei", "Comunidade Evangélica", "Original", "D", 76, "https://www.cifraclub.com.br/comunidade-evangelica/eu-navegarei/", now.minusDays(33)),
                librarySong("A Casa é Sua", "Casa Worship", "Original", "E", 74, "https://www.cifraclub.com.br/casa-worship/a-casa-e-sua/", now.minusDays(36)),
                librarySong("Lugar Secreto", "Gabriela Rocha", "Original", "D", 74, "https://www.cifraclub.com.br/gabriela-rocha/lugar-secreto/", now.minusDays(40)),
                librarySong("Não Há Deus Maior", "Aline Barros", "Original", "C", 76, "https://www.cifraclub.com.br/aline-barros/nao-ha-deus-maior/", now.minusDays(44)),
                librarySong("Rei da Glória", "Diante do Trono", "Original", "E", 78, "https://www.cifraclub.com.br/diante-do-trono/rei-da-gloria/", now.minusDays(48)),
                librarySong("Te Agradeço", "Diante do Trono", "Original", "D", 72, "https://www.cifraclub.com.br/diante-do-trono/te-agradeco/", now.minusDays(55)),
                librarySong("Em Teus Braços", "Laura Souguellis", "Original", "C", 72, "https://www.cifraclub.com.br/laura-souguellis/em-teus-bracos/", now.minusDays(60))
        );
        songLibraryItems.saveAll(base);
    }

    private SongLibraryItem librarySong(String title, String artist, String version, String songKey, Integer bpm, String chordUrl, LocalDateTime createdAt) {
        SongLibraryItem item = new SongLibraryItem();
        item.setTitle(title);
        item.setArtist(artist);
        item.setVersion(version == null || version.isBlank() ? "Original" : version);
        item.setSongKey(songKey);
        item.setBpm(bpm);
        item.setChordUrl(chordUrl);
        item.setYoutubeUrl(null);
        item.setCreatedByName("Sistema");
        item.setCreatedAt(createdAt == null ? LocalDateTime.now() : createdAt);
        return item;
    }

    private void seedUsers() {
        purgeLeaderLikeAccounts();

        // ROLE_ADMIN (acesso total)
        ensureUser("Marcelo Silva", "marcelo.admin@igreja.com", "admin123", "ROLE_ADMIN", 15);
        ensureUser("Guilherme Oliveira", "guilherme.admin@igreja.com", "admin123", "ROLE_ADMIN", 16);

        // Role Pastores
        ensureUser(LeadershipRoleCatalog.realisticSeedPersonName("PASTORES"), "pastores@igreja.com", "pastor123", "PASTORES", 17);

        // Role_CDL
        ensureUser(LeadershipRoleCatalog.realisticSeedPersonName("SECRETARIA"), "secretaria@igreja.com", "cdl123", "SECRETARIA", 18);
        ensureUser(LeadershipRoleCatalog.realisticSeedPersonName("VICE_PRESIDENTE"), "vice.presidente@igreja.com", "cdl123", "VICE_PRESIDENTE", 19);
        ensureUser(LeadershipRoleCatalog.realisticSeedPersonName("LIDER_DIACONATO"), "lider.diaconato@igreja.com", "cdl123", "LIDER_DIACONATO", 20);
        ensureUser(LeadershipRoleCatalog.realisticSeedPersonName("DIRETOR_PATRIMONIO"), "diretor.patrimonio@igreja.com", "cdl123", "DIRETOR_PATRIMONIO", 21);
        ensureUser(LeadershipRoleCatalog.realisticSeedPersonName("TESOUREIRO"), "tesoureiro@igreja.com", "cdl123", "TESOUREIRO", 22);

        // Role_Lideres
        ensureUser(LeadershipRoleCatalog.realisticSeedPersonName("LIDER_LOUVOR"), "lider.louvor@igreja.com", "lider123", "LIDER_LOUVOR", 23);
        ensureUser(LeadershipRoleCatalog.realisticSeedPersonName("LIDER_MIDIA"), "lider.midia@igreja.com", "lider123", "LIDER_MIDIA", 24);
        ensureUser(LeadershipRoleCatalog.realisticSeedPersonName("LIDER_JUNIKIDS"), "lider.junikids@igreja.com", "lider123", "LIDER_JUNIKIDS", 25);
        ensureUser(LeadershipRoleCatalog.realisticSeedPersonName("lider_MinisterioDança"), "lider.danca@igreja.com", "lider123", "lider_MinisterioDança", 14);
        ensureUser(LeadershipRoleCatalog.realisticSeedPersonName("LIDER_INTERCESSAO"), "lider.intercessao@igreja.com", "lider123", "LIDER_INTERCESSAO", 26);
        ensureUser(LeadershipRoleCatalog.realisticSeedPersonName("LIDER_JOVENS_ADOLESCENTES"), "lider.jovens.adoslecentes@igreja.com", "lider123", "LIDER_JOVENS_ADOLESCENTES", 27);
        ensureUser(LeadershipRoleCatalog.realisticSeedPersonName("LIDER_CASAIS"), "lider.casais@igreja.com", "lider123", "LIDER_CASAIS", 28);
        ensureUser(LeadershipRoleCatalog.realisticSeedPersonName("LIDER_CELULA_MISSOES"), "lider.celula.missoes@igreja.com", "lider123", "LIDER_CELULA_MISSOES", 9);
        ensureUser(LeadershipRoleCatalog.realisticSeedPersonName("LIDER_GRUPO_HOMENS"), "lider.grupo.homens@igreja.com", "lider123", "LIDER_GRUPO_HOMENS", 10);
        ensureUser(LeadershipRoleCatalog.realisticSeedPersonName("LIDER_GRUPO_MULHERES"), "lider.grupo.mulheres@igreja.com", "lider123", "LIDER_GRUPO_MULHERES", 11);

        // Compatibilidade com perfis antigos
        ensureUser(LeadershipRoleCatalog.realisticSeedPersonName("LEADER"), "lider@igreja.com", "lider123", "LEADER", 12);
        ensureUser("Ana Paula Ferreira", "membro@igreja.com", "membro123", "MEMBER", 5);

        /* Membros com nomes realistas (senha membro123) em ministérios distintos — lista na gestão de usuários */
        ensureMember("Patricia Santos", "patricia.santos@igreja.com", "membro123", "MIN_LOUVOR", 8);
        ensureMember("Rafael Costa", "rafael.costa@igreja.com", "membro123", "MIN_MIDIA", 11);
        ensureMember("Beatriz Lima", "beatriz.lima@igreja.com", "membro123", "MIN_DANCA", 19);
        ensureMember("Gabriel Souza", "gabriel.souza@igreja.com", "membro123", "MIN_JUNIKIDS", 4);
        ensureMember("Carla Mendes", "carla.mendes@igreja.com", "membro123", "CDL_SECRETARIA", 22);
        ensureMember("Lucas Alves", "lucas.alves@igreja.com", "membro123", "MIN_LOUVOR,MIN_MIDIA", 14);
        ensureMember("Fernanda Rocha", "fernanda.rocha@igreja.com", "membro123", "MIN_DANCA,MIN_JUNIKIDS", 7);
        ensureMember("Thiago Martins", "thiago.martins@igreja.com", "membro123", "MIN_MIDIA,MIN_JUNIKIDS,CDL_SECRETARIA", 3);

        users.findByEmailIgnoreCase("secretaria@igreja.com").ifPresent(u -> {
            u.setAreas("CDL_SECRETARIA,MIN_LOUVOR,MIN_JUNIKIDS");
            users.save(u);
        });
        users.findByEmailIgnoreCase("lider.louvor@igreja.com").ifPresent(u -> {
            u.setAreas("MIN_LOUVOR");
            users.save(u);
        });
        users.findByEmailIgnoreCase("lider.midia@igreja.com").ifPresent(u -> {
            u.setAreas("MIN_MIDIA");
            users.save(u);
        });
        users.findByEmailIgnoreCase("lider.junikids@igreja.com").ifPresent(u -> {
            u.setAreas("MIN_JUNIKIDS");
            users.save(u);
        });
        users.findByEmailIgnoreCase("lider.danca@igreja.com").ifPresent(u -> {
            u.setAreas("MIN_DANCA");
            users.save(u);
        });

        ensureDirectoryPlaceholders();
    }

    /**
     * Garante pelo menos um usuário por função de diretório (exceto admin), para a página de líderes.
     */
    private void ensureDirectoryPlaceholders() {
        for (String role : LeadershipRoleCatalog.allDirectoryRoles()) {
            boolean exists = users.findAll().stream().anyMatch(u -> role.equals(u.getRole()));
            if (exists) {
                continue;
            }
            String email = LeadershipRoleCatalog.placeholderEmail(role);
            if (users.findByEmailIgnoreCase(email).isPresent()) {
                continue;
            }
            String nome = LeadershipRoleCatalog.realisticSeedPersonName(role);
            ensureUser(nome, email, "lider123", role, 20);
            String areas = LeadershipRoleCatalog.suggestedAreasCsv(role);
            if (areas != null && !areas.isBlank()) {
                users.findByEmailIgnoreCase(email).ifPresent(u -> {
                    u.setAreas(areas);
                    users.save(u);
                });
            }
        }
    }

    private static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    /** Remove cadastros de líderes de ministério e placeholders do diretório para recriar com nomes realistas. */
    private void purgeLeaderLikeAccounts() {
        List<User> victims = users.findAll().stream()
                .filter(u -> {
                    String role = u.getRole();
                    if (role != null && isMinistryOrGenericLeaderRole(role)) {
                        return true;
                    }
                    String em = u.getEmail();
                    return em != null && em.toLowerCase(Locale.ROOT).endsWith("@igreja.local");
                })
                .collect(Collectors.toList());
        if (!victims.isEmpty()) {
            users.deleteAll(victims);
        }
    }

    private static boolean isMinistryOrGenericLeaderRole(String role) {
        if (role == null) {
            return false;
        }
        if ("LEADER".equalsIgnoreCase(role)) {
            return true;
        }
        if ("lider_MinisterioDança".equalsIgnoreCase(role)) {
            return true;
        }
        return role.startsWith("LIDER_");
    }

    private void ensureUser(String nome, String email, String rawPassword, String role, int birthDay) {
        String em = normalizeEmail(email);
        User user = users.findByEmailIgnoreCase(em).orElseGet(User::new);
        user.setNome(nome);
        user.setEmail(em);
        if (user.getId() == null) {
            user.setSenha(encoder.encode(rawPassword));
        }
        user.setRole(role);
        user.setBirthDate(LocalDate.now().withDayOfMonth(Math.max(1, Math.min(28, birthDay))));
        users.save(user);
    }

    private void ensureMember(String nome, String email, String rawPassword, String areasCsv, int birthDay) {
        String em = normalizeEmail(email);
        if (users.findByEmailIgnoreCase(em).isPresent()) {
            return;
        }
        User u = new User();
        u.setNome(nome);
        u.setEmail(em);
        u.setSenha(encoder.encode(rawPassword));
        u.setRole("MEMBER");
        u.setAreas(areasCsv);
        u.setBirthDate(LocalDate.now().withDayOfMonth(Math.max(1, Math.min(28, birthDay))));
        users.save(u);
    }

    private void seedEvents() {
        LocalDate today = LocalDate.now();

        List<ChurchEvent> existing = events.findAll();
        Set<String> existingKeys = new HashSet<>();
        for (ChurchEvent e : existing) {
            if (e.getTitle() != null && e.getStartAt() != null) {
                existingKeys.add(e.getTitle() + "|" + e.getStartAt().toString());
            }
        }

        int weeksAhead = 12;

        // Quarta-feira: Culto de Oração (19:45 - 20:15)
        LocalDate nextWednesday = today.with(TemporalAdjusters.nextOrSame(DayOfWeek.WEDNESDAY));
        for (int i = 0; i < weeksAhead; i++) {
            LocalDate date = nextWednesday.plusWeeks(i);
            LocalDateTime start = date.atTime(19, 45);
            String key = "Culto de Oração|" + start.toString();
            if (!existingKeys.contains(key)) {
                addEvent("Culto de Oração", "Momento de intercessão e busca espiritual.",
                        start, date.atTime(20, 15), "Igreja Local", "LOCAL");
                existingKeys.add(key);
            }
        }

        // Sexta-feira: Culto de Libertação (19:45 - 21:15)
        LocalDate nextFriday = today.with(TemporalAdjusters.nextOrSame(DayOfWeek.FRIDAY));
        for (int i = 0; i < weeksAhead; i++) {
            LocalDate date = nextFriday.plusWeeks(i);
            LocalDateTime start = date.atTime(19, 45);
            String key = "Culto de Libertação|" + start.toString();
            if (!existingKeys.contains(key)) {
                addEvent("Culto de Libertação", "Momento de oração, libertação e quebra de cadeias.",
                        start, date.atTime(21, 15), "Igreja Local", "LOCAL");
                existingKeys.add(key);
            }
        }

        // Domingo: Cultos (18:30 - 20:30) — sempre o próximo domingo e os seguintes
        LocalDate nextSunday = today.with(TemporalAdjusters.nextOrSame(DayOfWeek.SUNDAY));
        for (int i = 0; i < weeksAhead; i++) {
            LocalDate date = nextSunday.plusWeeks(i);
            String title = sundayTitleFor(date);
            LocalDateTime start = date.atTime(18, 30);
            String key = title + "|" + start.toString();
            if (!existingKeys.contains(key)) {
                addEvent(title, "Nosso encontro especial de domingo.",
                        start, date.atTime(20, 30), "Igreja Local", "LOCAL");
                existingKeys.add(key);
            }
        }

        // Eventos Especiais (Regionais/Estaduais) — adiciona apenas se ainda não existir por título
        String regionalKey = "Congresso Regional|" + today.plusDays(10).atTime(14, 0).toString();
        if (!existingKeys.contains(regionalKey)) {
            addEvent("Congresso Regional", "Encontro regional de todas as igrejas da região.",
                    today.plusDays(10).atTime(14, 0), today.plusDays(10).atTime(21, 0),
                    "Auditório Municipal de Sorocaba", "REGIONAL");
            existingKeys.add(regionalKey);
        }

        String estadualKey = "Convenção Estadual|" + today.plusDays(20).atTime(9, 0).toString();
        if (!existingKeys.contains(estadualKey)) {
            addEvent("Convenção Estadual", "Grande convenção estadual da Quadrangular.",
                    today.plusDays(20).atTime(9, 0), today.plusDays(22).atTime(18, 0),
                    "Expocenter São Paulo", "ESTADUAL");
            existingKeys.add(estadualKey);
        }
    }

    private String sundayTitleFor(LocalDate date) {
        LocalDate first = date.with(TemporalAdjusters.firstInMonth(DayOfWeek.SUNDAY));
        int index = (int) ChronoUnit.WEEKS.between(first, date) + 1;
        return switch (index) {
            case 1 -> "Culto da Família (1° Domingo)";
            case 2 -> "Culto de Santa Ceia (2° Domingo)";
            case 3 -> "Culto de Missões (3° Domingo)";
            case 4 -> "Culto da Família (4° Domingo)";
            default -> "Culto de Celebração";
        };
    }

    private void seedSchedulesFromCultos() {
        List<ChurchEvent> localCults = events.findAll().stream()
                .filter(e -> "LOCAL".equalsIgnoreCase(e.getClassification()))
                .sorted((a, b) -> a.getStartAt().compareTo(b.getStartAt()))
                .collect(Collectors.toList());

        Set<String> existing = new HashSet<>();
        for (MinistrySchedule s : schedule.findAll()) {
            String key = s.getServiceDate() + "|" + s.getServiceName() + "|" + s.getPersonName() + "|" + s.getRoleTitle();
            existing.add(key);
        }

        /*
         * Demonstração da matriz da secretaria: uma pessoa diferente por função no mesmo dia (15 funções),
         * sem câmera; transmissão + salinha com professora e auxiliar.
         */
        String[] demoPool = {
                "André Vasconcelos", "Patricia Santos", "Beatriz Lima", "Rafael Costa", "Gabriel Souza",
                "Carla Mendes", "Lucas Alves", "Fernanda Rocha", "Thiago Martins", "Renata Cristina Oliveira",
                "Marcos Vinícius", "Paulo Henrique Dias", "Juliana Freitas", "Bruno Cardoso", "Camila Nogueira",
                "Felipe Araújo", "Letícia Barbosa", "Isabela Nogueira", "Ricardo Gomes", "Pr. Roberto Mendonça",
                "Pra. Ana Paula Mendes", "Pedro Henrique Alves", "Larissa Monteiro", "Gustavo Ferreira",
        };
        int cultIndex = 0;
        for (ChurchEvent cult : localCults) {
            LocalDate d = cult.getStartAt().toLocalDate();
            String serviceName = cult.getTitle();
            int o = cultIndex * 15;

            ensureSchedule(existing, "Louvor", demoPool[(o + 0) % demoPool.length], d, serviceName, "Diretor Musical");
            ensureSchedule(existing, "Dança", demoPool[(o + 1) % demoPool.length], d, serviceName, "Ministra de Dança");
            ensureSchedule(existing, "Louvor", demoPool[(o + 2) % demoPool.length], d, serviceName, "Teclado");
            ensureSchedule(existing, "Louvor", demoPool[(o + 3) % demoPool.length], d, serviceName, "Bateria");
            ensureSchedule(existing, "Louvor", demoPool[(o + 4) % demoPool.length], d, serviceName, "Baixo");
            ensureSchedule(existing, "Louvor", demoPool[(o + 5) % demoPool.length], d, serviceName, "Guitarra");
            ensureSchedule(existing, "Louvor", demoPool[(o + 6) % demoPool.length], d, serviceName, "Violão");

            ensureSchedule(existing, "Mídia", demoPool[(o + 7) % demoPool.length], d, serviceName, "Transmissão");
            ensureSchedule(existing, "Mídia", demoPool[(o + 8) % demoPool.length], d, serviceName, "Operador de Som");
            ensureSchedule(existing, "Mídia", demoPool[(o + 9) % demoPool.length], d, serviceName, "Operador de Projeção");
            ensureSchedule(existing, "Mídia", demoPool[(o + 10) % demoPool.length], d, serviceName, "Redes sociais");

            ensureSchedule(existing, "Pregação", demoPool[(o + 11) % demoPool.length], d, serviceName, "Ministração");
            ensureSchedule(existing, "Diaconato", demoPool[(o + 12) % demoPool.length], d, serviceName, "Recepção");
            ensureSchedule(existing, "Salinhas das Crianças", demoPool[(o + 13) % demoPool.length], d, serviceName,
                    "Professor(a) Infantil");
            ensureSchedule(existing, "Salinhas das Crianças", demoPool[(o + 14) % demoPool.length], d, serviceName,
                    "Auxiliar Infantil");
            cultIndex++;
        }
    }

    private void ensureSchedule(Set<String> existing, String ministry, String person, LocalDate date, String service, String role) {
        String key = date + "|" + service + "|" + person + "|" + role;
        if (existing.contains(key)) return;
        addSchedule(ministry, person, date, service, role);
        existing.add(key);
    }

    private void seedOtherData() {
        leaders.deleteAll();
        String p = "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop";
        String p2 = "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop";
        String p3 = "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop";
        addLeader(1, "Pastorado", "Pr. Roberto Mendonça", "Pastor presidente", p);
        addLeader(2, "Pastorado", "Pra. Ana Paula Mendes", "Pastora auxiliar", p2);
        addLeader(3, "Louvor", "André Vasconcelos", "Ministro de louvor", p3);
        addLeader(4, "Juventude", "Felipe Araújo", "Líder de jovens", p);
        addLeader(5, "Infantil", "Letícia Barbosa", "Coordenadora Kids", p2);
        addLeader(6, "Ação social", "Pedro Henrique Alves", "Coordenador", p3);

        if (social.count() == 0) {
            SocialProject s1 = new SocialProject();
            s1.setTitle("Cesta básica mensal");
            s1.setDescription("Distribuição para famílias em vulnerabilidade. Cadastro na secretaria.");
            s1.setEventDate(LocalDate.now().plusDays(5));
            s1.setImageUrl("https://images.unsplash.com/photo-1593113598332-cd288d649433?w=800&fit=crop");
            social.save(s1);

            SocialProject s2 = new SocialProject();
            s2.setTitle("Visita aos lares");
            s2.setDescription("Equipes visitam idosos e enfermos com oração e companhia.");
            s2.setEventDate(LocalDate.now().plusDays(12));
            s2.setImageUrl("https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?w=800&fit=crop");
            social.save(s2);
        }

        if (cells.count() == 0) {
            CellGroup c1 = new CellGroup();
            c1.setName("Célula Centro");
            c1.setLeaderName("Marcos Vinícius e Fernanda Rocha");
            c1.setMeetingDay("Quarta-feira");
            c1.setMeetingTime("20:00");
            c1.setLocation("Rua das Flores, 100 — sala 302");
            c1.setLeaderWhatsapp("5511987654321");
            c1.setPhotoUrl(
                    "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=900&h=600&fit=crop");
            c1.setTestimonyStory(
                    "Na nossa célula, pessoas da família e da vizinhança ouviram a Palavra com mais proximidade. "
                            + "Em um dos encontros, um jovem decidiu entregar a vida a Jesus; hoje caminha com a igreja "
                            + "e participa da intercessão.");
            cells.save(c1);

            CellGroup c2 = new CellGroup();
            c2.setName("Célula Jardim");
            c2.setLeaderName("Lucas Gabriel Meireles");
            c2.setMeetingDay("Quinta-feira");
            c2.setMeetingTime("19:30");
            c2.setLocation("Av. Principal, 450");
            c2.setLeaderWhatsapp("5511976543210");
            c2.setPhotoUrl(
                    "https://images.unsplash.com/photo-1523240795612-9a054b0555de?w=900&h=600&fit=crop");
            c2.setTestimonyStory(
                    "O ambiente em casa favorece conversas honestas. Uma participante que vinha guardando dúvidas "
                            + "aceitou o Senhor após o estudo bíblico da semana — celebramos esse passo com ela e "
                            + "seguimos discipulando no dia a dia.");
            cells.save(c2);
        }
        seedBazaarAndShirtStock();
        enrichCellGroupsMedia();
    }

    private void seedBazaarAndShirtStock() {
        final BigDecimal bazarPrecoFixo = new BigDecimal("5.00");

        String imgJeans =
                "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=800&h=1000&fit=crop";
        String imgDress =
                "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800&h=1000&fit=crop";
        String imgJacket =
                "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&h=1000&fit=crop";
        String imgKids =
                "https://images.unsplash.com/photo-1519238263530-99bdd11dfcc9?w=800&h=1000&fit=crop";
        String imgBlouse =
                "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=800&h=1000&fit=crop";
        String imgSneakers =
                "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=800&h=1000&fit=crop";
        String imgBag =
                "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=800&h=1000&fit=crop";

        String imgShirtFold =
                "https://images.unsplash.com/photo-1618354691373-d851c43c9772?w=800&h=1000&fit=crop";
        String imgShirtHanging =
                "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&h=1000&fit=crop";
        String imgShirtGraphic =
                "https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800&h=1000&fit=crop";
        String imgShirtTeam =
                "https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=800&h=1000&fit=crop";

        if (bazaarClothing.count() == 0) {
            BazaarClothingItem b1 = new BazaarClothingItem();
            b1.setTitle("Calça jeans masculina");
            b1.setDescription("Peça doada; arrecadação revertida em projetos da igreja.");
            b1.setSizeLabel("42");
            b1.setConditionNote("Bom estado, lavada e higienizada.");
            b1.setPhotoUrl(imgJeans);
            b1.setPrice(bazarPrecoFixo);
            b1.setSortOrder(1);
            bazaarClothing.save(b1);

            BazaarClothingItem b2 = new BazaarClothingItem();
            b2.setTitle("Vestido social");
            b2.setDescription("Ideal para cultos e eventos; cor azul-marinho.");
            b2.setSizeLabel("M");
            b2.setConditionNote("Sem manchas; zíper ok.");
            b2.setPhotoUrl(imgDress);
            b2.setPrice(bazarPrecoFixo);
            b2.setSortOrder(2);
            bazaarClothing.save(b2);

            BazaarClothingItem b3 = new BazaarClothingItem();
            b3.setTitle("Jaqueta leve");
            b3.setDescription("Para dias frios; modelo unissex.");
            b3.setSizeLabel("G");
            b3.setConditionNote("Pequeno desgaste na manga (avisar na compra).");
            b3.setPhotoUrl(imgJacket);
            b3.setPrice(bazarPrecoFixo);
            b3.setSortOrder(3);
            bazaarClothing.save(b3);

            BazaarClothingItem b4 = new BazaarClothingItem();
            b4.setTitle("Conjunto infantil");
            b4.setDescription("Camiseta + bermuda; doação de família da igreja.");
            b4.setSizeLabel("6 anos");
            b4.setConditionNote("Ótimo estado.");
            b4.setPhotoUrl(imgKids);
            b4.setPrice(bazarPrecoFixo);
            b4.setSortOrder(4);
            bazaarClothing.save(b4);

            BazaarClothingItem b5 = new BazaarClothingItem();
            b5.setTitle("Blusa feminina manga longa");
            b5.setDescription("Tom neutro; combina com saia ou calça.");
            b5.setSizeLabel("P");
            b5.setConditionNote("Sem furos ou manchas.");
            b5.setPhotoUrl(imgBlouse);
            b5.setPrice(bazarPrecoFixo);
            b5.setSortOrder(5);
            bazaarClothing.save(b5);

            BazaarClothingItem b6 = new BazaarClothingItem();
            b6.setTitle("Tênis casual");
            b6.setDescription("Calçado doado; higienizado antes da venda.");
            b6.setSizeLabel("40 BR");
            b6.setConditionNote("Solado com uso moderado.");
            b6.setPhotoUrl(imgSneakers);
            b6.setPrice(bazarPrecoFixo);
            b6.setSortOrder(6);
            bazaarClothing.save(b6);

            BazaarClothingItem b7 = new BazaarClothingItem();
            b7.setTitle("Bolsa tiracolo");
            b7.setDescription("Acessório doado; zíperes funcionando.");
            b7.setSizeLabel("—");
            b7.setConditionNote("Interior limpo.");
            b7.setPhotoUrl(imgBag);
            b7.setPrice(bazarPrecoFixo);
            b7.setSortOrder(7);
            bazaarClothing.save(b7);
        }

        if (churchShirts.count() == 0) {
            ChurchShirtStockItem s1 = new ChurchShirtStockItem();
            s1.setName("Camisa oficial — edição 2025");
            s1.setCategory(ChurchShirtStockItem.CATEGORY_OFFICIAL);
            s1.setMinistryName(null);
            s1.setPrice(new BigDecimal("55.00"));
            s1.setStockQuantity(18);
            s1.setPhotoUrl(imgShirtHanging);
            s1.setDescription("Modelo anual da igreja; consulte tamanhos na secretaria.");
            s1.setSortOrder(1);
            churchShirts.save(s1);

            ChurchShirtStockItem s2 = new ChurchShirtStockItem();
            s2.setName("Camisa oficial — edição 2025 (P)");
            s2.setCategory(ChurchShirtStockItem.CATEGORY_OFFICIAL);
            s2.setPrice(new BigDecimal("55.00"));
            s2.setStockQuantity(10);
            s2.setPhotoUrl(imgShirtFold);
            s2.setDescription("Estoque separado por tamanho P.");
            s2.setSortOrder(2);
            churchShirts.save(s2);

            ChurchShirtStockItem s3 = new ChurchShirtStockItem();
            s3.setName("Camisa oficial — edição 2025 (G)");
            s3.setCategory(ChurchShirtStockItem.CATEGORY_OFFICIAL);
            s3.setPrice(new BigDecimal("55.00"));
            s3.setStockQuantity(7);
            s3.setPhotoUrl(imgShirtFold);
            s3.setDescription("Tamanho G disponível na secretaria.");
            s3.setSortOrder(3);
            churchShirts.save(s3);

            ChurchShirtStockItem s4 = new ChurchShirtStockItem();
            s4.setName("Camisa oficial — edição 2025 (GG)");
            s4.setCategory(ChurchShirtStockItem.CATEGORY_OFFICIAL);
            s4.setPrice(new BigDecimal("55.00"));
            s4.setStockQuantity(4);
            s4.setPhotoUrl(imgShirtHanging);
            s4.setDescription("Últimas unidades no tamanho GG.");
            s4.setSortOrder(4);
            churchShirts.save(s4);

            ChurchShirtStockItem s5 = new ChurchShirtStockItem();
            s5.setName("Camisa do ministério de Louvor");
            s5.setCategory(ChurchShirtStockItem.CATEGORY_MINISTRY);
            s5.setMinistryName("Louvor");
            s5.setPrice(new BigDecimal("48.00"));
            s5.setStockQuantity(9);
            s5.setPhotoUrl(imgShirtGraphic);
            s5.setDescription("Cor e logo do ministério; uso em cultos e ensaios.");
            s5.setSortOrder(5);
            churchShirts.save(s5);

            ChurchShirtStockItem s6 = new ChurchShirtStockItem();
            s6.setName("Camisa do ministério de Jovens");
            s6.setCategory(ChurchShirtStockItem.CATEGORY_MINISTRY);
            s6.setMinistryName("Jovens");
            s6.setPrice(new BigDecimal("45.00"));
            s6.setStockQuantity(0);
            s6.setPhotoUrl(imgShirtTeam);
            s6.setDescription("Esgotou no estoque; faça encomenda na secretaria.");
            s6.setSortOrder(6);
            churchShirts.save(s6);

            ChurchShirtStockItem s7 = new ChurchShirtStockItem();
            s7.setName("Camisa do ministério Infantil");
            s7.setCategory(ChurchShirtStockItem.CATEGORY_MINISTRY);
            s7.setMinistryName("Infantil");
            s7.setPrice(new BigDecimal("42.00"));
            s7.setStockQuantity(6);
            s7.setPhotoUrl(imgKids);
            s7.setDescription("Tamanhos infantis; disponível na secretaria.");
            s7.setSortOrder(7);
            churchShirts.save(s7);

            ChurchShirtStockItem s8 = new ChurchShirtStockItem();
            s8.setName("Camisa do ministério de Mídia");
            s8.setCategory(ChurchShirtStockItem.CATEGORY_MINISTRY);
            s8.setMinistryName("Mídia");
            s8.setPrice(new BigDecimal("50.00"));
            s8.setStockQuantity(5);
            s8.setPhotoUrl(imgShirtGraphic);
            s8.setDescription("Modelo para equipe de transmissão e comunicação.");
            s8.setSortOrder(8);
            churchShirts.save(s8);

            ChurchShirtStockItem s9 = new ChurchShirtStockItem();
            s9.setName("Camisa do ministério de Intercessão");
            s9.setCategory(ChurchShirtStockItem.CATEGORY_MINISTRY);
            s9.setMinistryName("Intercessão");
            s9.setPrice(new BigDecimal("46.00"));
            s9.setStockQuantity(12);
            s9.setPhotoUrl(imgShirtFold);
            s9.setDescription("Identificação discreta para o grupo de oração.");
            s9.setSortOrder(9);
            churchShirts.save(s9);
        }
    }

    /**
     * Preenche foto e relato em células antigas do seed (banco já existia sem os novos campos).
     */
    private void enrichCellGroupsMedia() {
        String ph1 = "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=900&h=600&fit=crop";
        String ph2 = "https://images.unsplash.com/photo-1523240795612-9a054b0555de?w=900&h=600&fit=crop";
        String t1 =
                "Na nossa célula, pessoas da família e da vizinhança ouviram a Palavra com mais proximidade. "
                        + "Em um dos encontros, um jovem decidiu entregar a vida a Jesus; hoje caminha com a igreja "
                        + "e participa da intercessão.";
        String t2 =
                "O ambiente em casa favorece conversas honestas. Uma participante que vinha guardando dúvidas "
                        + "aceitou o Senhor após o estudo bíblico da semana — celebramos esse passo com ela e "
                        + "seguimos discipulando no dia a dia.";
        for (CellGroup c : cells.findAll()) {
            boolean dirty = false;
            String name = c.getName() == null ? "" : c.getName();
            if (c.getPhotoUrl() == null || c.getPhotoUrl().isBlank()) {
                if (name.contains("Centro")) {
                    c.setPhotoUrl(ph1);
                    dirty = true;
                } else if (name.contains("Jardim")) {
                    c.setPhotoUrl(ph2);
                    dirty = true;
                }
            }
            if (c.getTestimonyStory() == null || c.getTestimonyStory().isBlank()) {
                if (name.contains("Centro")) {
                    c.setTestimonyStory(t1);
                    dirty = true;
                } else if (name.contains("Jardim")) {
                    c.setTestimonyStory(t2);
                    dirty = true;
                }
            }
            if (c.getLeaderWhatsapp() == null || c.getLeaderWhatsapp().isBlank()) {
                if (name.contains("Centro")) {
                    c.setLeaderWhatsapp("5511987654321");
                    dirty = true;
                } else if (name.contains("Jardim")) {
                    c.setLeaderWhatsapp("5511976543210");
                    dirty = true;
                }
            }
            if (dirty) {
                cells.save(c);
            }
        }
    }

    private void seedSongExamplesFromCultos() {
        List<ChurchEvent> localCults = events.findAll().stream()
                .filter(e -> "LOCAL".equalsIgnoreCase(e.getClassification()))
                .sorted((a, b) -> a.getStartAt().compareTo(b.getStartAt()))
                .collect(Collectors.toList());

        List<LocalDate> dates = localCults.stream()
                .map(e -> e.getStartAt().toLocalDate())
                .distinct()
                .limit(3)
                .collect(Collectors.toList());

        Set<String> existing = new HashSet<>();
        for (ScheduleSong s : songs.findAll()) {
            String key = s.getServiceDate() + "|" + s.getTitle() + "|" + (s.getVersion() == null ? "" : s.getVersion());
            existing.add(key);
        }

        for (LocalDate d : dates) {
            ensureSong(existing, d, "Aquieta Minh'alma", "Ao Vivo", "Ministério Zoe", 68, "D",
                    "https://www.youtube.com/watch?v=1sN0o6yZ7uQ", "https://www.cifraclub.com.br/ministerio-zoe/aquieta-minhalma/");
            ensureSong(existing, d, "Ousado Amor", "Original", "Isaias Saad", 76, "G",
                    "https://www.youtube.com/watch?v=V9V0Zt8b6dU", "https://www.cifraclub.com.br/isaias-saad/ousado-amor/");
            ensureSong(existing, d, "Rei do Meu Coração", "Ao Vivo", "Aline Barros", 74, "C",
                    "https://www.youtube.com/watch?v=0m4n0rVqXq8", "https://www.cifraclub.com.br/aline-barros/rei-do-meu-coracao/");
        }
    }

    private void ensureSong(Set<String> existing, LocalDate date, String title, String version, String artist, Integer bpm, String songKey,
            String youtubeUrl, String chordUrl) {
        String key = date + "|" + title + "|" + (version == null ? "" : version);
        if (existing.contains(key)) return;
        ScheduleSong s = new ScheduleSong();
        s.setServiceDate(date);
        s.setTitle(title);
        s.setVersion(version);
        s.setArtist(artist);
        s.setBpm(bpm);
        s.setSongKey(songKey);
        s.setYoutubeUrl(youtubeUrl);
        s.setChordUrl(chordUrl);
        s.setCreatedByName("Sistema");
        s.setCreatedAt(LocalDateTime.now());
        songs.save(s);
        existing.add(key);
    }

    private void addEvent(String title, String desc, LocalDateTime start, LocalDateTime end, String loc, String classification) {
        ChurchEvent e = new ChurchEvent();
        e.setTitle(title);
        e.setDescription(desc);
        e.setStartAt(start);
        e.setEndAt(end);
        e.setLocation(loc);
        e.setClassification(classification);
        events.save(e);
    }

    private void addSchedule(String ministry, String person, LocalDate date, String service, String role) {
        MinistrySchedule s = new MinistrySchedule();
        s.setMinistryName(ministry);
        s.setPersonName(person);
        s.setServiceDate(date);
        s.setServiceName(service);
        s.setRoleTitle(role);
        s.setConfirmed(false);
        schedule.save(s);
    }

    private void addLeader(int order, String dept, String name, String role, String photo) {
        Leader l = new Leader();
        l.setSortOrder(order);
        l.setDepartment(dept);
        l.setName(name);
        l.setRoleTitle(role);
        l.setPhotoUrl(photo);
        leaders.save(l);
    }

    private void seedEngagementPatrimonyGivingDemo() {
        if (siteHits.count() == 0) {
            String[] sessions = {"sess-demo-1", "sess-demo-2", "sess-demo-3", "sess-demo-4"};
            for (int i = 0; i < 32; i++) {
                SiteAccessLog hit = new SiteAccessLog();
                hit.setSessionKey(sessions[i % sessions.length]);
                hit.setCreatedAt(LocalDateTime.now().minusHours(i * 2L));
                siteHits.save(hit);
            }
        }
        if (visitLogs.count() == 0) {
            for (int i = 0; i < 7; i++) {
                ChurchVisitLog v = new ChurchVisitLog();
                v.setVisitorName(i % 2 == 0 ? "Visitante " + (i + 1) : null);
                v.setVisitDate(LocalDate.now().minusDays(i));
                v.setNotes("Culto dominical");
                v.setCreatedAt(LocalDateTime.now().minusDays(i));
                visitLogs.save(v);
            }
        }
        if (cellInterests.count() == 0) {
            CellInterestLead c1 = new CellInterestLead();
            c1.setNome("João Demonstração");
            c1.setEmail("joao.demo@email.com");
            c1.setTelefone("(15) 99999-0001");
            c1.setMensagem("Gostaria de uma célula perto do centro.");
            c1.setCreatedAt(LocalDateTime.now().minusDays(2));
            cellInterests.save(c1);
            CellInterestLead c2 = new CellInterestLead();
            c2.setNome("Maria Demonstração");
            c2.setEmail("maria.demo@email.com");
            c2.setTelefone("(15) 98888-0002");
            c2.setMensagem("Primeira vez na igreja, queremos participar.");
            c2.setCreatedAt(LocalDateTime.now().minusDays(9));
            cellInterests.save(c2);
        }
        if (givingRecords.count() == 0) {
            addGivingAt(GivingRecord.KIND_CESTA, 42, null, "Campanha junho", LocalDate.now().minusDays(20), 45);
            addGivingAt(GivingRecord.KIND_COBERTOR, 18, null, "Inverno — arrecadação mês", LocalDate.now().minusDays(15), 40);
            addGivingAt(GivingRecord.KIND_DIZIMO, 56, new BigDecimal("12400.00"), "Consolidado cultos", LocalDate.now().minusDays(7), 35);
            addGivingAt(GivingRecord.KIND_OFERTA, 34, new BigDecimal("2100.50"), "Ofertas especiais", LocalDate.now().minusDays(7), 35);
            addGivingAt(GivingRecord.KIND_CESTA, 12, null, "Doação avulsa", LocalDate.now().minusDays(2), 2);
            addGivingAt(GivingRecord.KIND_CESTA, 6, null, "Entrega semanal", LocalDate.now().minusDays(1), 1);
            addGivingAt(GivingRecord.KIND_COBERTOR, 9, null, null, LocalDate.now().minusDays(5), 5);
            addGivingAt(GivingRecord.KIND_OFERTA, 12, new BigDecimal("880.00"), "Campanha Páscoa", LocalDate.now().minusDays(14), 18);
            addGivingAt(GivingRecord.KIND_DIZIMO, 8, new BigDecimal("1920.00"), "Encargo regional", LocalDate.now().minusDays(21), 22);
            addGivingAt(GivingRecord.KIND_CESTA, 20, null, "Mutirão social", LocalDate.now().minusDays(30), 32);
            addGivingAt(GivingRecord.KIND_COBERTOR, 5, null, "Doação loja parceira", LocalDate.now().minusDays(10), 9);
        }
        seedCultReportsDemoForPdf();
        if (patrimonyItems.count() == 0) {
            addPatItem("Microfone sem fio Shure", "Som", 4, "Plataforma", "Set para louvor");
            addPatItem("Caixa de som ativa 15\"", "Som", 2, "Depósito", "");
            addPatItem("Mesa de som digital", "Som", 1, "Salão", "16 canais");
            addPatItem("Projetor laser", "Mídia", 2, "Cabine mídia", "");
            addPatItem("Cadeiras empilháveis", "Mobiliário", 120, "Salão", "Inventário parcial");
        }
        if (patrimonyRequests.count() == 0) {
            PatrimonyRequest pr = new PatrimonyRequest();
            pr.setTitle("Novos microfones para o palco");
            pr.setDescription("Substituição de dois microfones com chiado intermitente nos domingos.");
            pr.setCoMinistries("Louvor + Mídia");
            pr.setStatus(PatrimonyRequest.STATUS_REVIEW);
            pr.setRequesterEmail("lider.louvor@igreja.com");
            pr.setRequesterName("André Vasconcelos");
            pr.setCreatedAt(LocalDateTime.now().minusDays(3));
            patrimonyItems.findAll().stream()
                    .filter(i -> i.getName() != null && i.getName().toLowerCase(Locale.ROOT).contains("microfone"))
                    .findFirst()
                    .ifPresent(pr::setLinkedItem);
            patrimonyRequests.save(pr);
        }
    }

    private void addGivingAt(String kind, int qty, BigDecimal amount, String notes, LocalDate serviceDate, long createdDaysAgo) {
        GivingRecord g = new GivingRecord();
        g.setKind(kind);
        g.setQuantity(qty);
        g.setAmountReais(amount);
        g.setNotes(notes);
        g.setServiceDate(serviceDate);
        g.setCreatedAt(LocalDateTime.now().minusDays(createdDaysAgo).withHour(14).withMinute(15));
        givingRecords.save(g);
    }

    /** Relatórios de culto com ofertas e dízimos para testar PDF na página Relatórios. */
    private void seedCultReportsDemoForPdf() {
        if (cultReports.count() > 0) {
            return;
        }
        LocalDate d1 = LocalDate.now().minusDays(5);
        CultServiceReport r1 = new CultServiceReport();
        r1.setCultDate(d1);
        r1.setFilledByName("Marcos Vinícius");
        r1.setFilledByEmail("lider.diaconato@igreja.com");
        r1.setPastorsPresent("Pr. Roberto Mendonça, Pra. Ana Paula Mendes");
        r1.setAdults(88);
        r1.setChildren(19);
        r1.setVisitors(6);
        r1.setTotalAttendees(113);
        r1.setPreacher("Pr. Roberto Mendonça");
        r1.setSpiritBaptisms(1);
        r1.setConversions(2);
        r1.setChildrenPresented(0);
        r1.setWaterBaptisms(0);
        r1.setDeaconsPresent("Paulo, Lucas, Fernanda — recepção e salão.");
        r1.setOfferingCash(new BigDecimal("410.00"));
        r1.setOfferingPix(new BigDecimal("980.50"));
        r1.setOfferingCard(new BigDecimal("220.00"));
        r1.setOfferingTotal(new BigDecimal("1610.50"));
        r1.setOfferingTotalConfirmed(true);
        r1.setTreasuryUpdatedAt(LocalDateTime.now().minusDays(4).withHour(21).withMinute(30));
        r1.setTreasuryFilledByEmail("tesoureiro@igreja.com");
        CultTitheLine t1 = new CultTitheLine();
        t1.setReport(r1);
        t1.setPersonName("Maria Aparecida Souza");
        t1.setAmount(new BigDecimal("180.00"));
        t1.setPaymentCash(true);
        r1.getTithes().add(t1);
        CultTitheLine t2 = new CultTitheLine();
        t2.setReport(r1);
        t2.setPersonName("José Carlos Lima");
        t2.setAmount(new BigDecimal("350.00"));
        t2.setPaymentCash(false);
        r1.getTithes().add(t2);
        cultReports.save(r1);

        LocalDate d2 = LocalDate.now().minusDays(12);
        CultServiceReport r2 = new CultServiceReport();
        r2.setCultDate(d2);
        r2.setFilledByName("Fernanda Rocha");
        r2.setFilledByEmail("secretaria@igreja.com");
        r2.setPastorsPresent("Pr. Roberto Mendonça");
        r2.setAdults(102);
        r2.setChildren(24);
        r2.setVisitors(11);
        r2.setTotalAttendees(137);
        r2.setPreacher("Convidado Pr. Daniel Alves");
        r2.setSpiritBaptisms(0);
        r2.setConversions(1);
        r2.setChildrenPresented(1);
        r2.setWaterBaptisms(1);
        r2.setDeaconsPresent("Equipe completa — 6 diáconos.");
        r2.setOfferingCash(new BigDecimal("295.00"));
        r2.setOfferingPix(new BigDecimal("1340.00"));
        r2.setOfferingCard(new BigDecimal("410.00"));
        r2.setOfferingTotal(new BigDecimal("2045.00"));
        r2.setOfferingTotalConfirmed(true);
        r2.setTreasuryUpdatedAt(LocalDateTime.now().minusDays(11).withHour(22).withMinute(0));
        r2.setTreasuryFilledByEmail("tesoureiro@igreja.com");
        CultTitheLine t3 = new CultTitheLine();
        t3.setReport(r2);
        t3.setPersonName("Ana Beatriz Ferreira");
        t3.setAmount(new BigDecimal("95.50"));
        t3.setPaymentCash(true);
        r2.getTithes().add(t3);
        cultReports.save(r2);

        LocalDate d3 = LocalDate.now().minusDays(19);
        CultServiceReport r3 = new CultServiceReport();
        r3.setCultDate(d3);
        r3.setFilledByName("Lucas Gabriel Meireles");
        r3.setFilledByEmail("vice.presidente@igreja.com");
        r3.setPastorsPresent("Pra. Ana Paula Mendes");
        r3.setAdults(76);
        r3.setChildren(15);
        r3.setVisitors(4);
        r3.setTotalAttendees(95);
        r3.setPreacher("Pra. Ana Paula Mendes");
        r3.setSpiritBaptisms(0);
        r3.setConversions(0);
        r3.setChildrenPresented(0);
        r3.setWaterBaptisms(0);
        r3.setDeaconsPresent("Marcos, Letícia.");
        r3.setOfferingCash(new BigDecimal("180.00"));
        r3.setOfferingPix(new BigDecimal("760.00"));
        r3.setOfferingCard(new BigDecimal("95.00"));
        r3.setOfferingTotal(new BigDecimal("1035.00"));
        r3.setOfferingTotalConfirmed(false);
        r3.setTreasuryUpdatedAt(LocalDateTime.now().minusDays(18).withHour(20).withMinute(45));
        r3.setTreasuryFilledByEmail("tesoureiro@igreja.com");
        cultReports.save(r3);
    }

    private void addPatItem(String name, String cat, int qty, String loc, String notes) {
        ChurchAssetItem it = new ChurchAssetItem();
        it.setName(name);
        it.setCategory(cat);
        it.setQuantity(qty);
        it.setLocation(loc);
        it.setNotes(notes);
        patrimonyItems.save(it);
    }
}
