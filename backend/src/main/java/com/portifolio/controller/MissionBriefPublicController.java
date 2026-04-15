package com.portifolio.controller;

import com.portifolio.model.MissionCultBrief;
import com.portifolio.repository.MissionCultBriefRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/public/mission-brief")
public class MissionBriefPublicController {

    private final MissionCultBriefRepository missionCultBriefRepository;

    public MissionBriefPublicController(MissionCultBriefRepository missionCultBriefRepository) {
        this.missionCultBriefRepository = missionCultBriefRepository;
    }

    @GetMapping
    public Map<String, Object> listUpcoming() {
        LocalDate from = LocalDate.now().minusDays(1);
        List<MissionCultBrief> rows = missionCultBriefRepository.findByMissionDateGreaterThanEqualOrderByMissionDateAsc(from);
        List<Map<String, Object>> items = rows.stream().map(this::toRow).toList();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("items", items);
        return out;
    }

    private Map<String, Object> toRow(MissionCultBrief b) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", b.getId());
        m.put("missionDate", b.getMissionDate());
        m.put("theme", b.getTheme());
        m.put("dressCode", b.getDressCode());
        m.put("leaderInfo", b.getLeaderInfo());
        m.put("updatedAt", b.getUpdatedAt());
        return m;
    }
}
