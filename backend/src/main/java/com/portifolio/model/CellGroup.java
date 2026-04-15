package com.portifolio.model;

import jakarta.persistence.*;

@Entity
@Table(name = "cell_groups")
public class CellGroup {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false, length = 120)
    private String leaderName;

    /** WhatsApp do líder (apenas dígitos, com DDI, ex.: 5511999990000) — usado no site para wa.me. */
    @Column(name = "leader_whatsapp", length = 32)
    private String leaderWhatsapp;

    @Column(length = 120)
    private String meetingDay;

    @Column(length = 80)
    private String meetingTime;

    @Column(length = 300)
    private String location;

    /** Foto do encontro em casa (URL pública). */
    @Column(length = 600)
    private String photoUrl;

    /** Breve relato de decisões por Cristo ou impacto na célula (opcional). */
    @Column(length = 1500)
    private String testimonyStory;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getLeaderName() {
        return leaderName;
    }

    public void setLeaderName(String leaderName) {
        this.leaderName = leaderName;
    }

    public String getLeaderWhatsapp() {
        return leaderWhatsapp;
    }

    public void setLeaderWhatsapp(String leaderWhatsapp) {
        this.leaderWhatsapp = leaderWhatsapp;
    }

    public String getMeetingDay() {
        return meetingDay;
    }

    public void setMeetingDay(String meetingDay) {
        this.meetingDay = meetingDay;
    }

    public String getMeetingTime() {
        return meetingTime;
    }

    public void setMeetingTime(String meetingTime) {
        this.meetingTime = meetingTime;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public String getPhotoUrl() {
        return photoUrl;
    }

    public void setPhotoUrl(String photoUrl) {
        this.photoUrl = photoUrl;
    }

    public String getTestimonyStory() {
        return testimonyStory;
    }

    public void setTestimonyStory(String testimonyStory) {
        this.testimonyStory = testimonyStory;
    }
}
