package com.portifolio.controller;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.text.Normalizer;
import java.util.Locale;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.ObjectMapper;

import com.portifolio.model.MinistrySchedule;
import com.portifolio.model.ScheduleChatMessage;
import com.portifolio.model.ScheduleSong;
import com.portifolio.repository.MinistryScheduleRepository;
import com.portifolio.repository.ScheduleChatMessageRepository;
import com.portifolio.repository.ScheduleSongRepository;
import com.portifolio.repository.UserRepository;

@RestController
@RequestMapping("/api/schedule")
public class MinistryScheduleController {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private static final Set<String> SONG_WRITE_ROLES = Set.of(
            "roleadmin",
            "admin",
            "ministro",
            "liderlouvor",
            "liderdelouvor",
            "lidermidia",
            "liderdemidia"
    );
    private static final Set<String> PARTICIPANT_WRITE_ROLES = Set.of(
            "roleadmin",
            "admin",
            "lidermidia",
            "liderdemidia",
            "liderlouvor",
            "liderdelouvor",
            "secretaria"
    );

    private final MinistryScheduleRepository repository;
    private final ScheduleChatMessageRepository chatRepository;
    private final ScheduleSongRepository songRepository;
    private final UserRepository userRepository;

    public MinistryScheduleController(
            MinistryScheduleRepository repository,
            ScheduleChatMessageRepository chatRepository,
            ScheduleSongRepository songRepository,
            UserRepository userRepository
    ) {
        this.repository = repository;
        this.chatRepository = chatRepository;
        this.songRepository = songRepository;
        this.userRepository = userRepository;
    }

    @GetMapping
    public List<MinistrySchedule> listUpcoming() {
        return repository.findByServiceDateGreaterThanEqualOrderByServiceDateAsc(LocalDate.now().minusWeeks(1));
    }

    @PostMapping("/{id}/confirm")
    public ResponseEntity<?> confirm(@PathVariable Long id) {
        return repository.findById(id)
                .map(s -> {
                    s.setConfirmed(true);
                    s.setDeclined(false);
                    repository.save(s);
                    return ResponseEntity.ok(Map.of("message", "Escala confirmada com sucesso!"));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{id}/decline")
    public ResponseEntity<?> decline(@PathVariable Long id) {
        return repository.findById(id)
                .map(s -> {
                    s.setConfirmed(false);
                    s.setDeclined(true);
                    repository.save(s);
                    return ResponseEntity.ok(Map.of("message", "Recusa registrada com sucesso!"));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/chat")
    public ResponseEntity<?> listChat(@RequestParam String date) {
        LocalDate d;
        try {
            d = LocalDate.parse(date);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Data inválida. Use YYYY-MM-DD."));
        }
        return ResponseEntity.ok(chatRepository.findByServiceDateOrderByCreatedAtAsc(d));
    }

    @PostMapping("/chat")
    public ResponseEntity<?> postChat(@RequestParam String date, @RequestBody Map<String, String> body) {
        LocalDate d;
        try {
            d = LocalDate.parse(date);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Data inválida. Use YYYY-MM-DD."));
        }

        String message = body == null ? null : body.get("message");
        if (message == null || message.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Mensagem não pode ser vazia."));
        }
        String trimmed = message.trim();
        if (trimmed.length() > 2000) {
            return ResponseEntity.badRequest().body(Map.of("message", "Mensagem muito longa."));
        }

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String email = auth != null ? auth.getName() : null;
        String author = email;
        if (email != null) {
            author = userRepository.findByEmail(email).map(u -> u.getNome()).orElse(email);
        }

        ScheduleChatMessage m = new ScheduleChatMessage();
        m.setServiceDate(d);
        m.setAuthorName(author == null ? "Usuário" : author);
        m.setMessage(trimmed);
        m.setCreatedAt(LocalDateTime.now());

        return ResponseEntity.ok(chatRepository.save(m));
    }

    @GetMapping("/songs")
    public ResponseEntity<?> listSongs(@RequestParam String date) {
        LocalDate d;
        try {
            d = LocalDate.parse(date);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Data inválida. Use YYYY-MM-DD."));
        }
        return ResponseEntity.ok(songRepository.findByServiceDateOrderByCreatedAtAsc(d));
    }

    @PostMapping("/songs")
    public ResponseEntity<?> addSong(@RequestParam String date, @RequestBody Map<String, Object> body) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (!canWriteSongs(auth)) {
            return ResponseEntity.status(403).body(Map.of(
                    "message",
                    "Apenas as roles Ministro, Líder de Louvor e Líder Mídia podem adicionar músicas."
            ));
        }

        LocalDate d;
        try {
            d = LocalDate.parse(date);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Data inválida. Use YYYY-MM-DD."));
        }

        String title = body == null ? null : String.valueOf(body.getOrDefault("title", "")).trim();
        if (title == null || title.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Nome da música é obrigatório."));
        }
        if (title.length() > 200) {
            return ResponseEntity.badRequest().body(Map.of("message", "Nome da música muito longo."));
        }

        String artist = body == null ? null : String.valueOf(body.getOrDefault("artist", "")).trim();
        if (artist != null && artist.length() > 200) {
            return ResponseEntity.badRequest().body(Map.of("message", "Artista muito longo."));
        }
        if (artist != null && artist.isBlank()) {
            artist = null;
        }

        String version = body == null ? null : String.valueOf(body.getOrDefault("version", "")).trim();
        if (version != null && version.length() > 80) {
            return ResponseEntity.badRequest().body(Map.of("message", "Versão muito longa."));
        }
        if (version == null || version.isBlank()) {
            version = "";
        }

        Integer bpm = null;
        if (body != null && body.get("bpm") != null) {
            try {
                Object raw = body.get("bpm");
                if (raw instanceof Number) {
                    bpm = ((Number) raw).intValue();
                } else {
                    String s = String.valueOf(raw).trim();
                    int dot = s.indexOf('.');
                    if (dot > 0) {
                        s = s.substring(0, dot);
                    }
                    bpm = Integer.valueOf(s);
                }
            } catch (Exception ignored) {
                return ResponseEntity.badRequest().body(Map.of("message", "BPM inválido."));
            }
            if (bpm < 30 || bpm > 260) {
                return ResponseEntity.badRequest().body(Map.of("message", "BPM fora do intervalo."));
            }
        }

        String songKey = body == null ? null : String.valueOf(body.getOrDefault("songKey", "")).trim();
        if (songKey != null && songKey.length() > 40) {
            return ResponseEntity.badRequest().body(Map.of("message", "Tom muito longo."));
        }
        if (songKey != null && songKey.isBlank()) {
            songKey = null;
        }

        String keysByMinisterJson = null;
        if (body != null && body.get("keysByMinister") != null) {
            try {
                keysByMinisterJson = objectMapper.writeValueAsString(body.get("keysByMinister"));
                if (keysByMinisterJson.length() > 2000) {
                    return ResponseEntity.badRequest().body(Map.of("message", "Tons por ministro muito longos."));
                }
            } catch (Exception e) {
                return ResponseEntity.badRequest().body(Map.of("message", "Tons por ministro inválidos."));
            }
        }

        String youtubeUrl = body == null ? null : String.valueOf(body.getOrDefault("youtubeUrl", "")).trim();
        if (youtubeUrl != null && youtubeUrl.length() > 600) {
            return ResponseEntity.badRequest().body(Map.of("message", "Link do YouTube muito longo."));
        }
        if (youtubeUrl != null && youtubeUrl.isBlank()) {
            youtubeUrl = null;
        }

        String chordUrl = body == null ? null : String.valueOf(body.getOrDefault("chordUrl", "")).trim();
        if (chordUrl != null && chordUrl.length() > 600) {
            return ResponseEntity.badRequest().body(Map.of("message", "Link da cifra muito longo."));
        }
        if (chordUrl != null && chordUrl.isBlank()) {
            chordUrl = null;
        }

        String email = auth != null ? auth.getName() : null;
        String author = email;
        if (email != null) {
            author = userRepository.findByEmail(email).map(u -> u.getNome()).orElse(email);
        }

        ScheduleSong s = new ScheduleSong();
        s.setServiceDate(d);
        s.setTitle(title);
        s.setArtist(artist);
        s.setVersion(version);
        s.setBpm(bpm);
        s.setSongKey(songKey);
        s.setKeysByMinisterJson(keysByMinisterJson);
        s.setYoutubeUrl(youtubeUrl);
        s.setChordUrl(chordUrl);
        s.setCreatedByName(author == null ? "Usuário" : author);
        s.setCreatedAt(LocalDateTime.now());

        if (songRepository.existsByServiceDateAndTitleIgnoreCaseAndVersionIgnoreCase(d, title, version)) {
            return ResponseEntity.status(409).body(Map.of("message", "Esta música já está no repertório desta escala."));
        }

        return ResponseEntity.ok(songRepository.save(s));
    }

    @PostMapping("/participants")
    public ResponseEntity<?> addParticipant(@RequestParam String date, @RequestBody Map<String, Object> body) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (!canWriteParticipants(auth)) {
            return ResponseEntity.status(403).body(Map.of(
                    "message",
                    "Apenas as roles Líder Mídia, Líder Louvor e Secretaria podem inserir participantes."
            ));
        }

        LocalDate d;
        try {
            d = LocalDate.parse(date);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Data inválida. Use YYYY-MM-DD."));
        }

        String personName = body == null ? null : String.valueOf(body.getOrDefault("personName", "")).trim();
        if (personName == null || personName.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Nome do participante é obrigatório."));
        }
        if (personName.length() > 120) {
            return ResponseEntity.badRequest().body(Map.of("message", "Nome do participante muito longo."));
        }

        String roleTitle = body == null ? null : String.valueOf(body.getOrDefault("roleTitle", "")).trim();
        if (roleTitle == null || roleTitle.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Função é obrigatória."));
        }
        if (roleTitle.length() > 120) {
            return ResponseEntity.badRequest().body(Map.of("message", "Função muito longa."));
        }

        String ministryName = body == null ? null : String.valueOf(body.getOrDefault("ministryName", "")).trim();
        if (ministryName == null || ministryName.isBlank()) {
            ministryName = "Geral";
        }
        if (ministryName.length() > 120) {
            return ResponseEntity.badRequest().body(Map.of("message", "Ministério muito longo."));
        }

        String serviceName = body == null ? null : String.valueOf(body.getOrDefault("serviceName", "")).trim();
        if (serviceName == null || serviceName.isBlank()) {
            List<MinistrySchedule> sameDay = repository.findByServiceDateOrderByIdAsc(d);
            serviceName = sameDay.isEmpty() ? "Culto" : (sameDay.get(0).getServiceName() == null ? "Culto" : sameDay.get(0).getServiceName());
        }
        if (serviceName.length() > 120) {
            return ResponseEntity.badRequest().body(Map.of("message", "Nome do culto muito longo."));
        }

        if (repository.existsByServiceDateAndPersonNameIgnoreCaseAndRoleTitleIgnoreCase(d, personName, roleTitle)) {
            return ResponseEntity.status(409).body(Map.of("message", "Este participante já está escalado nesta função para este dia."));
        }

        MinistrySchedule schedule = new MinistrySchedule();
        schedule.setServiceDate(d);
        schedule.setServiceName(serviceName);
        schedule.setMinistryName(ministryName);
        schedule.setPersonName(personName);
        schedule.setRoleTitle(roleTitle);
        schedule.setConfirmed(false);
        schedule.setDeclined(false);

        return ResponseEntity.ok(repository.save(schedule));
    }

    private boolean canWriteSongs(Authentication auth) {
        if (auth == null || auth.getAuthorities() == null) return false;
        return auth.getAuthorities().stream()
                .map(a -> normalizeRole(a.getAuthority()))
                .anyMatch(SONG_WRITE_ROLES::contains);
    }

    private boolean canWriteParticipants(Authentication auth) {
        if (auth == null || auth.getAuthorities() == null) return false;
        return auth.getAuthorities().stream()
                .map(a -> normalizeRole(a.getAuthority()))
                .anyMatch(PARTICIPANT_WRITE_ROLES::contains);
    }

    private String normalizeRole(String value) {
        if (value == null) return "";
        String normalized = Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]", "");
        return normalized;
    }
}
