package com.portifolio.dto;

import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public class AdminUserUpdateRequest {

    @Size(max = 100)
    private String nome;

    @Size(max = 600)
    private String photoUrl;

    private LocalDate birthDate;

    @Size(max = 100)
    private String role;

    /**
     * Lista completa de cargos (ordem importa: o primeiro é o perfil principal em JWT).
     * Se preenchida, substitui {@link #role} isolado.
     */
    private List<String> roles;

    /** Códigos de ministério; valores inválidos são ignorados no servidor. */
    private List<String> areas;

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getPhotoUrl() {
        return photoUrl;
    }

    public void setPhotoUrl(String photoUrl) {
        this.photoUrl = photoUrl;
    }

    public LocalDate getBirthDate() {
        return birthDate;
    }

    public void setBirthDate(LocalDate birthDate) {
        this.birthDate = birthDate;
    }

    public List<String> getRoles() {
        return roles;
    }

    public void setRoles(List<String> roles) {
        this.roles = roles;
    }

    public List<String> getAreas() {
        return areas;
    }

    public void setAreas(List<String> areas) {
        this.areas = areas;
    }
}
