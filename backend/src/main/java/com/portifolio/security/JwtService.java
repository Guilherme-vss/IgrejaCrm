package com.portifolio.security;

import com.portifolio.config.JwtProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

import com.portifolio.util.UserExtraRoles;

@Service
public class JwtService {

    private final JwtProperties properties;

    public JwtService(JwtProperties properties) {
        this.properties = properties;
    }

    public String generateToken(String email, Long userId, String role) {
        return generateToken(email, userId, role, null);
    }

    public String generateToken(String email, Long userId, String role, String extraRolesCsv) {
        Date now = new Date();
        Date exp = new Date(now.getTime() + properties.getExpirationMs());
        String extras = extraRolesCsv == null ? "" : UserExtraRoles.toCsvOrNull(UserExtraRoles.parseFromCsv(extraRolesCsv));
        if (extras == null) {
            extras = "";
        }
        return Jwts.builder()
                .subject(email)
                .claim("uid", userId)
                .claim("role", role)
                .claim("extraRoles", extras)
                .issuedAt(now)
                .expiration(exp)
                .signWith(signingKey())
                .compact();
    }

    public String extractRole(String token) {
        return parse(token).get("role", String.class);
    }

    public String extractExtraRoles(String token) {
        String v = parse(token).get("extraRoles", String.class);
        return v == null ? "" : v;
    }

    public String extractEmail(String token) {
        return parse(token).getSubject();
    }

    public boolean isValid(String token) {
        try {
            parse(token);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private Claims parse(String token) {
        return Jwts.parser()
                .verifyWith(signingKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    private SecretKey signingKey() {
        byte[] key = properties.getSecret().getBytes(StandardCharsets.UTF_8);
        return Keys.hmacShaKeyFor(key);
    }
}
