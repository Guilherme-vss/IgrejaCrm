package com.portifolio.controller;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.ObjectMapper;

import com.portifolio.model.MinistrySchedule;
import com.portifolio.model.ScheduleChatMessage;
import com.portifolio.model.ScheduleSong;
import com.portifolio.model.ScheduleSupportMaterial;
import com.portifolio.model.SongLibraryItem;
import com.portifolio.repository.MinistryScheduleRepository;
import com.portifolio.repository.ScheduleChatMessageRepository;
import com.portifolio.repository.ScheduleSongRepository;
import com.portifolio.repository.ScheduleSupportMaterialRepository;
import com.portifolio.repository.SongLibraryItemRepository;
import com.portifolio.repository.UserRepository;
import com.portifolio.util.SecretariaAccess;

@RestController
@RequestMapping("/api/schedule")
public class MinistryScheduleController {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private static final HttpClient HTTP_CLIENT = HttpClient.newBuilder().build();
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
            "secretaria",
            "liderministeriodanca"
    );

    private final MinistryScheduleRepository repository;
    private final ScheduleChatMessageRepository chatRepository;
    private final ScheduleSongRepository songRepository;
    private final ScheduleSupportMaterialRepository supportMaterialRepository;
    private final SongLibraryItemRepository songLibraryItemRepository;
    private final UserRepository userRepository;

    public MinistryScheduleController(
            MinistryScheduleRepository repository,
            ScheduleChatMessageRepository chatRepository,
            ScheduleSongRepository songRepository,
            ScheduleSupportMaterialRepository supportMaterialRepository,
            SongLibraryItemRepository songLibraryItemRepository,
            UserRepository userRepository
    ) {
        this.repository = repository;
        this.chatRepository = chatRepository;
        this.songRepository = songRepository;
        this.supportMaterialRepository = supportMaterialRepository;
        this.songLibraryItemRepository = songLibraryItemRepository;
        this.userRepository = userRepository;
    }

    @GetMapping
    public List<MinistrySchedule> listUpcoming() {
        return repository.findByServiceDateGreaterThanEqualOrderByServiceDateAsc(LocalDate.now().minusWeeks(1));
    }

    @GetMapping("/range")
    public ResponseEntity<?> listByRange(@RequestParam String from, @RequestParam String to) {
        try {
            LocalDate f = LocalDate.parse(String.valueOf(from).trim());
            LocalDate t = LocalDate.parse(String.valueOf(to).trim());
            if (t.isBefore(f)) {
                return ResponseEntity.badRequest().body(Map.of("message", "Data final anterior à inicial."));
            }
            if (f.plusDays(400).isBefore(t)) {
                return ResponseEntity.badRequest().body(Map.of("message", "Intervalo máximo de 400 dias."));
            }
            return ResponseEntity.ok(repository.findByServiceDateBetweenOrderByServiceDateAscIdAsc(f, t));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Datas inválidas (use yyyy-MM-dd)."));
        }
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

    @GetMapping("/resources")
    public ResponseEntity<?> listResources(@RequestParam String date, @RequestParam String group) {
        LocalDate d;
        try {
            d = LocalDate.parse(date);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Data inválida. Use YYYY-MM-DD."));
        }
        String groupKey = getMinistryGroupKey(group);
        return ResponseEntity.ok(supportMaterialRepository.findByServiceDateAndMinistryGroupKeyOrderByCreatedAtDesc(d, groupKey));
    }

    @GetMapping("/song-preview")
    public ResponseEntity<?> previewSongFromUrl(@RequestParam String url) {
        String input = url == null ? "" : url.trim();
        if (input.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "URL inválida."));
        }
        URI uri;
        try {
            uri = URI.create(input);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", "URL inválida."));
        }
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
        if (!"http".equals(scheme) && !"https".equals(scheme)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Apenas URLs HTTP/HTTPS são aceitas."));
        }

        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase(Locale.ROOT);
        String title = null;
        String artist = null;
        String songKey = null;

        try {
            if (host.contains("cifraclub")) {
                List<String> segments = List.of(uri.getPath().split("/")).stream()
                        .map(String::trim)
                        .filter(s -> !s.isBlank())
                        .toList();
                if (segments.size() >= 2) {
                    title = slugToName(segments.get(segments.size() - 1));
                    artist = slugToName(segments.get(segments.size() - 2));
                } else if (segments.size() == 1) {
                    title = slugToName(segments.get(0));
                }

                String html = fetchRemoteBody(input);
                if (html != null && !html.isBlank()) {
                    songKey = extractSongKey(html);
                }
            }
        } catch (Exception ignored) {
            // Fallback parcial com dados de URL, sem quebrar o fluxo.
        }

        return ResponseEntity.ok(Map.of(
                "title", title == null ? "" : title,
                "artist", artist == null ? "" : artist,
                "songKey", songKey == null ? "" : songKey
        ));
    }

    @GetMapping("/library-songs")
    public ResponseEntity<?> listLibrarySongs() {
        return ResponseEntity.ok(songLibraryItemRepository.findAllByOrderByCreatedAtDesc());
    }

    @PostMapping("/library-songs")
    public ResponseEntity<?> addLibrarySong(@RequestBody Map<String, Object> body) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (!canWriteSongs(auth)) {
            return ResponseEntity.status(403).body(Map.of(
                    "message",
                    "Apenas as roles Ministro, Líder de Louvor e Líder Mídia podem salvar na biblioteca."
            ));
        }

        String title = body == null ? null : String.valueOf(body.getOrDefault("title", "")).trim();
        if (title == null || title.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Nome da música é obrigatório."));
        }
        if (title.length() > 200) {
            return ResponseEntity.badRequest().body(Map.of("message", "Nome da música muito longo."));
        }

        String version = body == null ? null : String.valueOf(body.getOrDefault("version", "")).trim();
        if (version != null && version.length() > 80) {
            return ResponseEntity.badRequest().body(Map.of("message", "Versão muito longa."));
        }
        if (version == null || version.isBlank()) {
            version = "Original";
        }

        if (songLibraryItemRepository.existsByTitleIgnoreCaseAndVersionIgnoreCase(title, version)) {
            return ResponseEntity.status(409).body(Map.of("message", "Esta música já existe na biblioteca."));
        }

        String artist = body == null ? null : String.valueOf(body.getOrDefault("artist", "")).trim();
        if (artist != null && artist.length() > 200) {
            return ResponseEntity.badRequest().body(Map.of("message", "Artista muito longo."));
        }
        if (artist != null && artist.isBlank()) artist = null;

        Integer bpm = null;
        if (body != null && body.get("bpm") != null) {
            try {
                Object raw = body.get("bpm");
                if (raw instanceof Number) {
                    bpm = ((Number) raw).intValue();
                } else {
                    String s = String.valueOf(raw).trim();
                    int dot = s.indexOf('.');
                    if (dot > 0) s = s.substring(0, dot);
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
        if (songKey != null && songKey.isBlank()) songKey = null;

        String youtubeUrl = body == null ? null : String.valueOf(body.getOrDefault("youtubeUrl", "")).trim();
        if (youtubeUrl != null && youtubeUrl.length() > 600) {
            return ResponseEntity.badRequest().body(Map.of("message", "Link do YouTube muito longo."));
        }
        if (youtubeUrl != null && youtubeUrl.isBlank()) youtubeUrl = null;

        String chordUrl = body == null ? null : String.valueOf(body.getOrDefault("chordUrl", "")).trim();
        if (chordUrl != null && chordUrl.length() > 600) {
            return ResponseEntity.badRequest().body(Map.of("message", "Link da cifra muito longo."));
        }
        if (chordUrl != null && chordUrl.isBlank()) chordUrl = null;

        String email = auth != null ? auth.getName() : null;
        String author = email;
        if (email != null) {
            author = userRepository.findByEmail(email).map(u -> u.getNome()).orElse(email);
        }

        SongLibraryItem item = new SongLibraryItem();
        item.setTitle(title);
        item.setVersion(version);
        item.setArtist(artist);
        item.setBpm(bpm);
        item.setSongKey(songKey);
        item.setYoutubeUrl(youtubeUrl);
        item.setChordUrl(chordUrl);
        item.setCreatedByName(author == null ? "Usuário" : author);
        item.setCreatedAt(LocalDateTime.now());

        return ResponseEntity.ok(songLibraryItemRepository.save(item));
    }

    @PutMapping("/library-songs/{id}")
    public ResponseEntity<?> updateLibrarySong(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (!canWriteSongs(auth)) {
            return ResponseEntity.status(403).body(Map.of(
                    "message",
                    "Apenas as roles Ministro, Líder de Louvor e Líder Mídia podem editar na biblioteca."
            ));
        }

        return songLibraryItemRepository.findById(id)
                .map(existing -> {
                    String title = body == null ? null : String.valueOf(body.getOrDefault("title", "")).trim();
                    if (title == null || title.isBlank()) {
                        return ResponseEntity.badRequest().body(Map.of("message", "Nome da música é obrigatório."));
                    }
                    if (title.length() > 200) {
                        return ResponseEntity.badRequest().body(Map.of("message", "Nome da música muito longo."));
                    }

                    String version = body == null ? null : String.valueOf(body.getOrDefault("version", "")).trim();
                    if (version != null && version.length() > 80) {
                        return ResponseEntity.badRequest().body(Map.of("message", "Versão muito longa."));
                    }
                    if (version == null || version.isBlank()) {
                        version = "Original";
                    }

                    if (songLibraryItemRepository.existsByTitleIgnoreCaseAndVersionIgnoreCaseAndIdNot(title, version, existing.getId())) {
                        return ResponseEntity.status(409).body(Map.of("message", "Esta música já existe na biblioteca."));
                    }

                    String artist = body == null ? null : String.valueOf(body.getOrDefault("artist", "")).trim();
                    if (artist != null && artist.length() > 200) {
                        return ResponseEntity.badRequest().body(Map.of("message", "Artista muito longo."));
                    }
                    if (artist != null && artist.isBlank()) artist = null;

                    Integer bpm = null;
                    if (body != null && body.get("bpm") != null) {
                        try {
                            Object raw = body.get("bpm");
                            if (raw instanceof Number) {
                                bpm = ((Number) raw).intValue();
                            } else {
                                String s = String.valueOf(raw).trim();
                                int dot = s.indexOf('.');
                                if (dot > 0) s = s.substring(0, dot);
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
                    if (songKey != null && songKey.isBlank()) songKey = null;

                    String youtubeUrl = body == null ? null : String.valueOf(body.getOrDefault("youtubeUrl", "")).trim();
                    if (youtubeUrl != null && youtubeUrl.length() > 600) {
                        return ResponseEntity.badRequest().body(Map.of("message", "Link do YouTube muito longo."));
                    }
                    if (youtubeUrl != null && youtubeUrl.isBlank()) youtubeUrl = null;

                    String chordUrl = body == null ? null : String.valueOf(body.getOrDefault("chordUrl", "")).trim();
                    if (chordUrl != null && chordUrl.length() > 600) {
                        return ResponseEntity.badRequest().body(Map.of("message", "Link da cifra muito longo."));
                    }
                    if (chordUrl != null && chordUrl.isBlank()) chordUrl = null;

                    existing.setTitle(title);
                    existing.setVersion(version);
                    existing.setArtist(artist);
                    existing.setBpm(bpm);
                    existing.setSongKey(songKey);
                    existing.setYoutubeUrl(youtubeUrl);
                    existing.setChordUrl(chordUrl);

                    return ResponseEntity.ok(songLibraryItemRepository.save(existing));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/library-songs/{id}")
    public ResponseEntity<?> deleteLibrarySong(@PathVariable Long id) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (!canWriteSongs(auth)) {
            return ResponseEntity.status(403).body(Map.of(
                    "message",
                    "Apenas as roles Ministro, Líder de Louvor e Líder Mídia podem remover da biblioteca."
            ));
        }
        return songLibraryItemRepository.findById(id)
                .map(existing -> {
                    songLibraryItemRepository.delete(existing);
                    return ResponseEntity.ok(Map.of("message", "Música removida da biblioteca."));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/resources")
    public ResponseEntity<?> addResource(@RequestParam String date, @RequestParam String group, @RequestBody Map<String, Object> body) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (!canWriteParticipants(auth) && !canWriteSongs(auth)) {
            return ResponseEntity.status(403).body(Map.of(
                    "message",
                    "Sem permissão para adicionar material de apoio."
            ));
        }
        LocalDate d;
        try {
            d = LocalDate.parse(date);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Data inválida. Use YYYY-MM-DD."));
        }
        String groupKey = getMinistryGroupKey(group);
        String title = body == null ? null : String.valueOf(body.getOrDefault("title", "")).trim();
        if (title == null || title.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Título do material é obrigatório."));
        }
        if (title.length() > 180) {
            return ResponseEntity.badRequest().body(Map.of("message", "Título do material muito longo."));
        }
        String topic = body == null ? null : String.valueOf(body.getOrDefault("topic", "")).trim();
        if (topic != null && topic.length() > 180) {
            return ResponseEntity.badRequest().body(Map.of("message", "Tema muito longo."));
        }
        if (topic != null && topic.isBlank()) {
            topic = null;
        }
        String fileUrl = body == null ? null : String.valueOf(body.getOrDefault("fileUrl", "")).trim();
        if (fileUrl != null && fileUrl.length() > 800) {
            return ResponseEntity.badRequest().body(Map.of("message", "Link do material muito longo."));
        }
        if (fileUrl != null && fileUrl.isBlank()) {
            fileUrl = null;
        }
        String notes = body == null ? null : String.valueOf(body.getOrDefault("notes", "")).trim();
        if (notes != null && notes.length() > 800) {
            return ResponseEntity.badRequest().body(Map.of("message", "Descrição muito longa."));
        }
        if (notes != null && notes.isBlank()) {
            notes = null;
        }
        String email = auth != null ? auth.getName() : null;
        String author = email;
        if (email != null) {
            author = userRepository.findByEmail(email).map(u -> u.getNome()).orElse(email);
        }
        ScheduleSupportMaterial material = new ScheduleSupportMaterial();
        material.setServiceDate(d);
        material.setMinistryGroupKey(groupKey);
        material.setTopic(topic);
        material.setTitle(title);
        material.setFileUrl(fileUrl);
        material.setNotes(notes);
        material.setCreatedByName(author == null ? "Usuário" : author);
        material.setCreatedAt(LocalDateTime.now());
        return ResponseEntity.ok(supportMaterialRepository.save(material));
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

    @PutMapping("/songs/{id}")
    public ResponseEntity<?> updateSong(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (!canWriteSongs(auth)) {
            return ResponseEntity.status(403).body(Map.of(
                    "message",
                    "Apenas as roles Ministro, Líder de Louvor e Líder Mídia podem editar músicas."
            ));
        }

        return songRepository.findById(id)
                .map(existing -> {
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

                    if (songRepository.existsByServiceDateAndTitleIgnoreCaseAndVersionIgnoreCaseAndIdNot(
                            existing.getServiceDate(),
                            title,
                            version,
                            existing.getId()
                    )) {
                        return ResponseEntity.status(409).body(Map.of("message", "Esta música já está no repertório desta escala."));
                    }

                    existing.setTitle(title);
                    existing.setArtist(artist);
                    existing.setVersion(version);
                    existing.setBpm(bpm);
                    existing.setSongKey(songKey);
                    existing.setKeysByMinisterJson(keysByMinisterJson);
                    existing.setYoutubeUrl(youtubeUrl);
                    existing.setChordUrl(chordUrl);

                    return ResponseEntity.ok(songRepository.save(existing));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/songs/{id}")
    public ResponseEntity<?> deleteSong(@PathVariable Long id) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (!canWriteSongs(auth)) {
            return ResponseEntity.status(403).body(Map.of(
                    "message",
                    "Apenas as roles Ministro, Líder de Louvor e Líder Mídia podem remover músicas."
            ));
        }

        return songRepository.findById(id)
                .map(existing -> {
                    songRepository.delete(existing);
                    return ResponseEntity.ok(Map.of("message", "Música removida com sucesso."));
                })
                .orElse(ResponseEntity.notFound().build());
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

        List<MinistrySchedule> sameDaySchedules = repository.findByServiceDateOrderByIdAsc(d);
        String targetGroupKey = getMinistryGroupKey(ministryName);
        if ("kids-room".equals(targetGroupKey)) {
            long kidsCount = sameDaySchedules.stream()
                    .filter(s -> "kids-room".equals(getMinistryGroupKey(s.getMinistryName())))
                    .count();
            if (kidsCount >= 2) {
                return ResponseEntity.status(409).body(Map.of(
                        "message",
                        "A escala das Salinhas das Crianças permite no máximo 2 pessoas por culto."
                ));
            }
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

    @PutMapping("/notes")
    public ResponseEntity<?> saveGroupNotes(@RequestParam String date, @RequestParam String group, @RequestBody Map<String, Object> body) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            return ResponseEntity.status(401).body(Map.of("message", "Sessão inválida ou expirada."));
        }
        LocalDate d;
        try {
            d = LocalDate.parse(date);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Data inválida. Use YYYY-MM-DD."));
        }
        String notes = body == null ? null : String.valueOf(body.getOrDefault("notes", "")).trim();
        if (notes != null && notes.length() > 1500) {
            return ResponseEntity.badRequest().body(Map.of("message", "Anotações muito longas."));
        }
        if (notes != null && notes.isBlank()) {
            notes = null;
        }

        String targetGroupKey = getMinistryGroupKey(group);
        List<MinistrySchedule> sameDay = repository.findByServiceDateOrderByIdAsc(d);
        int updated = 0;
        for (MinistrySchedule schedule : sameDay) {
            if (targetGroupKey.equals(getMinistryGroupKey(schedule.getMinistryName()))) {
                schedule.setNotes(notes);
                repository.save(schedule);
                updated++;
            }
        }
        return ResponseEntity.ok(Map.of("updated", updated, "message", "Anotações salvas com sucesso."));
    }

    private boolean canWriteSongs(Authentication auth) {
        if (auth == null || auth.getAuthorities() == null) return false;
        return auth.getAuthorities().stream()
                .map(a -> normalizeRole(a.getAuthority()))
                .anyMatch(SONG_WRITE_ROLES::contains);
    }

    private boolean canWriteParticipants(Authentication auth) {
        if (auth == null || auth.getAuthorities() == null) return false;
        boolean jwtOk = auth.getAuthorities().stream()
                .map(a -> normalizeRole(a.getAuthority()))
                .anyMatch(PARTICIPANT_WRITE_ROLES::contains);
        if (jwtOk) {
            return true;
        }
        String email = auth.getName();
        if (email == null || email.isBlank()) {
            return false;
        }
        return userRepository.findByEmailIgnoreCase(email.trim())
                .map(SecretariaAccess::canAccess)
                .orElse(false);
    }

    private String normalizeRole(String value) {
        if (value == null) return "";
        String normalized = Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]", "");
        if (normalized.startsWith("role") && normalized.length() > 4) {
            normalized = normalized.substring(4);
        }
        return normalized;
    }

    private String getMinistryGroupKey(String ministryName) {
        String key = normalizeRole(ministryName);
        // Frontend envia a chave canônica "worship-media-dance"; após normalizeRole vira "worshipmediadance",
        // que não contém os substrings louvor/midia/danca — sem isso, notas/recursos do Louvor não salvam.
        if ("worshipmediadance".equals(key)) {
            return "worship-media-dance";
        }
        if (key.contains("midia") || key.contains("louvor") || key.contains("danca")) {
            return "worship-media-dance";
        }
        if (key.contains("diacon")) {
            return "diaconato";
        }
        if (key.contains("preg")) {
            return "pregacao";
        }
        if (key.contains("salinha") || key.contains("crianc") || key.contains("infantil") || key.contains("kids")) {
            return "kids-room";
        }
        return key.isBlank() ? "geral" : key;
    }

    private String fetchRemoteBody(String url) {
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("User-Agent", "Mozilla/5.0")
                    .timeout(java.time.Duration.ofSeconds(8))
                    .GET()
                    .build();
            HttpResponse<String> response = HTTP_CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                return response.body();
            }
        } catch (Exception ignored) {
            return "";
        }
        return "";
    }

    private String extractSongKey(String html) {
        if (html == null || html.isBlank()) return "";

        String normalizedHtml = html.replace("&nbsp;", " ");

        // Prioridade máxima para estrutura real da Cifra Club:
        // ...Tom</li><li>A</li><li>Bb</li>...
        Pattern cifraClubTomListPattern = Pattern.compile("Tom\\s*</li>\\s*<li>\\s*([A-G](?:#|b)?(?:m|maj7|m7|7|sus2|sus4|dim|aug)?)\\s*<", Pattern.CASE_INSENSITIVE);
        Matcher cifraClubTomListMatcher = cifraClubTomListPattern.matcher(normalizedHtml);
        if (cifraClubTomListMatcher.find()) {
            String key = cifraClubTomListMatcher.group(1) == null ? "" : cifraClubTomListMatcher.group(1).trim();
            if (!key.isBlank()) return key;
        }

        // Prioridade máxima: capturar exatamente "Tom: X" (T maiúsculo).
        String plainText = normalizedHtml
                .replaceAll("(?is)<script.*?>.*?</script>", " ")
                .replaceAll("(?is)<style.*?>.*?</style>", " ")
                .replaceAll("<[^>]+>", " ")
                .replaceAll("\\s+", " ")
                .trim();

        Pattern exactTomPattern = Pattern.compile("\\bTom\\s*[:\\-]\\s*([A-G](?:#|b)?(?:m|maj7|m7|7|sus2|sus4|dim|aug)?)\\b");
        Matcher exactTomMatcher = exactTomPattern.matcher(plainText);
        if (exactTomMatcher.find()) {
            String key = exactTomMatcher.group(1) == null ? "" : exactTomMatcher.group(1).trim();
            if (!key.isBlank()) return key;
        }

        // Fallback secundário em HTML quando o texto vier quebrado por tags.
        Pattern htmlTomPattern = Pattern.compile("Tom\\s*[:\\-]\\s*(?:<[^>]+>\\s*)*([A-G](?:#|b)?(?:m|maj7|m7|7|sus2|sus4|dim|aug)?)");
        Matcher htmlTomMatcher = htmlTomPattern.matcher(normalizedHtml);
        if (htmlTomMatcher.find()) {
            String key = htmlTomMatcher.group(1) == null ? "" : htmlTomMatcher.group(1).trim();
            if (!key.isBlank()) return key;
        }

        return "";
    }

    private String slugToName(String slug) {
        if (slug == null || slug.isBlank()) return "";
        String cleaned = slug
                .replaceAll("\\.[a-zA-Z0-9]{2,5}$", "")
                .replace('-', ' ')
                .replace('_', ' ')
                .replaceAll("\\s+", " ")
                .trim();
        if (cleaned.isBlank()) return "";
        String[] parts = cleaned.split(" ");
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < parts.length; i++) {
            String p = parts[i];
            if (p.isBlank()) continue;
            out.append(Character.toUpperCase(p.charAt(0)));
            if (p.length() > 1) out.append(p.substring(1));
            if (i < parts.length - 1) out.append(' ');
        }
        return out.toString().trim();
    }
}
