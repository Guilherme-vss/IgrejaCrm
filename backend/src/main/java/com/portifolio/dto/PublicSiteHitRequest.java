package com.portifolio.dto;

import jakarta.validation.constraints.Size;

public class PublicSiteHitRequest {

    @Size(max = 80)
    private String sessionKey;

    public String getSessionKey() {
        return sessionKey;
    }

    public void setSessionKey(String sessionKey) {
        this.sessionKey = sessionKey;
    }
}
