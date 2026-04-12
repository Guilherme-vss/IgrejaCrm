package com.portifolio.config;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.portifolio.model.CellGroup;
import com.portifolio.model.ChurchEvent;
import com.portifolio.model.Leader;
import com.portifolio.model.MinistrySchedule;
import com.portifolio.model.ScheduleSong;
import com.portifolio.model.SocialProject;
import com.portifolio.model.User;
import com.portifolio.repository.CellGroupRepository;
import com.portifolio.repository.ChurchEventRepository;
import com.portifolio.repository.LeaderRepository;
import com.portifolio.repository.MinistryScheduleRepository;
import com.portifolio.repository.ScheduleSongRepository;
import com.portifolio.repository.SocialProjectRepository;
import com.portifolio.repository.UserRepository;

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

    public DataSeeder(
            ChurchEventRepository events,
            MinistryScheduleRepository schedule,
            ScheduleSongRepository songs,
            LeaderRepository leaders,
            SocialProjectRepository social,
            CellGroupRepository cells,
            UserRepository users,
            PasswordEncoder encoder) {
        this.events = events;
        this.schedule = schedule;
        this.songs = songs;
        this.leaders = leaders;
        this.social = social;
        this.cells = cells;
        this.users = users;
        this.encoder = encoder;
    }

    @Override
    public void run(String... args) {
        seedUsers();
        seedEvents();
        seedSchedulesFromCultos();
        seedOtherData();
    }

    private void seedUsers() {
        // ROLE_ADMIN (acesso total)
        ensureUser("MARCELO_ADMIN", "marcelo.admin@igreja.com", "admin123", "ROLE_ADMIN", 15);
        ensureUser("GUILHERME_ADMIN", "guilherme.admin@igreja.com", "admin123", "ROLE_ADMIN", 16);

        // Role Pastores
        ensureUser("PASTOR_EXEMPLO", "pastores@igreja.com", "pastor123", "PASTORES", 17);

        // Role_CDL
        ensureUser("SECRETARIA", "secretaria@igreja.com", "cdl123", "SECRETARIA", 18);
        ensureUser("VICE_PRESIDENTE", "vice.presidente@igreja.com", "cdl123", "VICE_PRESIDENTE", 19);
        ensureUser("LIDER_DIACONATO", "lider.diaconato@igreja.com", "cdl123", "LIDER_DIACONATO", 20);
        ensureUser("DIRETOR_PATRIMONIO", "diretor.patrimonio@igreja.com", "cdl123", "DIRETOR_PATRIMONIO", 21);
        ensureUser("TESOUREIRO", "tesoureiro@igreja.com", "cdl123", "TESOUREIRO", 22);

        // Role_Lideres
        ensureUser("LIDER_LOUVOR", "lider.louvor@igreja.com", "lider123", "LIDER_LOUVOR", 23);
        ensureUser("LIDER_MIDIA", "lider.midia@igreja.com", "lider123", "LIDER_MIDIA", 24);
        ensureUser("LIDER_JUNIKIDS", "lider.junikids@igreja.com", "lider123", "LIDER_JUNIKIDS", 25);
        ensureUser("LIDER_INTERCESSAO", "lider.intercessao@igreja.com", "lider123", "LIDER_INTERCESSAO", 26);
        ensureUser("LIDER_JOVENS_ADOLESCENTES", "lider.jovens.adoslecentes@igreja.com", "lider123", "LIDER_JOVENS_ADOLESCENTES", 27);
        ensureUser("LIDER_CASAIS", "lider.casais@igreja.com", "lider123", "LIDER_CASAIS", 28);
        ensureUser("LIDER_CELULA_MISSOES", "lider.celula.missoes@igreja.com", "lider123", "LIDER_CELULA_MISSOES", 9);
        ensureUser("LIDER_GRUPO_HOMENS", "lider.grupo.homens@igreja.com", "lider123", "LIDER_GRUPO_HOMENS", 10);
        ensureUser("LIDER_GRUPO_MULHERES", "lider.grupo.mulheres@igreja.com", "lider123", "LIDER_GRUPO_MULHERES", 11);

        // Compatibilidade com perfis antigos
        ensureUser("Líder de Ministério", "lider@igreja.com", "lider123", "LEADER", 12);
        ensureUser("Membro Exemplo", "membro@igreja.com", "membro123", "MEMBER", 5);
    }

    private void ensureUser(String nome, String email, String rawPassword, String role, int birthDay) {
        User user = users.findByEmail(email).orElseGet(User::new);
        user.setNome(nome);
        user.setEmail(email);
        if (user.getId() == null) {
            user.setSenha(encoder.encode(rawPassword));
        }
        user.setRole(role);
        user.setBirthDate(LocalDate.now().withDayOfMonth(Math.max(1, Math.min(28, birthDay))));
        users.save(user);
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

        for (ChurchEvent cult : localCults) {
            LocalDate d = cult.getStartAt().toLocalDate();
            String serviceName = cult.getTitle();

            ensureSchedule(existing, "Mídia", "Membro Exemplo", d, serviceName, "Operador de Projeção");
            ensureSchedule(existing, "Mídia", "Membro Exemplo", d, serviceName, "Câmera");
            ensureSchedule(existing, "Louvor", "David Lima", d, serviceName, "Violonista");
            ensureSchedule(existing, "Diaconato", "Rafael Costa", d, serviceName, "Recepção");
            ensureSchedule(existing, "Pregação", "Pr. Carlos Mendes", d, serviceName, "Ministração");
        }
    }

    private void ensureSchedule(Set<String> existing, String ministry, String person, LocalDate date, String service, String role) {
        String key = date + "|" + service + "|" + person + "|" + role;
        if (existing.contains(key)) return;
        addSchedule(ministry, person, date, service, role);
        existing.add(key);
    }

    private void seedOtherData() {
        if (leaders.count() == 0) {
            String p = "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop";
            String p2 = "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop";
            String p3 = "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop";
            addLeader(1, "Pastorado", "Pr. Carlos Mendes", "Pastor presidente", p);
            addLeader(2, "Pastorado", "Pra. Ana Mendes", "Pastora auxiliar", p2);
            addLeader(3, "Louvor", "David Lima", "Ministro de música", p3);
            addLeader(4, "Juventude", "Rafael Costa", "Líder de jovens", p);
            addLeader(5, "Infantil", "Juliana Reis", "Coordenadora Kids", p2);
            addLeader(6, "Ação social", "Pedro Alves", "Coordenador", p3);
        }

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
            c1.setLeaderName("Marcos e Fernanda");
            c1.setMeetingDay("Quarta-feira");
            c1.setMeetingTime("20:00");
            c1.setLocation("Rua das Flores, 100 — sala 302");
            cells.save(c1);

            CellGroup c2 = new CellGroup();
            c2.setName("Célula Jardim");
            c2.setLeaderName("Lucas Oliveira");
            c2.setMeetingDay("Quinta-feira");
            c2.setMeetingTime("19:30");
            c2.setLocation("Av. Principal, 450");
            cells.save(c2);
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
}
