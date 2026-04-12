package com.portifolio.dto;

public class AuthResponse {

    private String token;
    private String email;
    private String nome;
    private Long userId;
    private String role;

    public AuthResponse() {
    }

    public AuthResponse(String token, String email, String nome, Long userId, String role) {
        this.token = token;
        this.email = email;
        this.nome = nome;
        this.userId = userId;
        this.role = role;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }
}
