package com.portifolio.controller;

import com.portifolio.dto.AuthResponse;
import com.portifolio.dto.LoginRequest;
import com.portifolio.dto.RegisterRequest;
import com.portifolio.model.User;
import com.portifolio.security.JwtService;
import com.portifolio.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService userService;
    private final JwtService jwtService;

    public AuthController(UserService userService, JwtService jwtService) {
        this.userService = userService;
        this.jwtService = jwtService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        User user = userService.registerFromDto(request);
        String token = jwtService.generateToken(user.getEmail(), user.getId(), user.getRole());
        return ResponseEntity.ok(new AuthResponse(token, user.getEmail(), user.getNome(), user.getId(), user.getRole()));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        return userService.authenticate(request.getEmail(), request.getSenha())
                .map(user -> {
                    String token = jwtService.generateToken(user.getEmail(), user.getId(), user.getRole());
                    return ResponseEntity.ok((Object) new AuthResponse(token, user.getEmail(), user.getNome(), user.getId(), user.getRole()));
                })
                .orElse(ResponseEntity.status(401).body(Map.of("message", "Credenciais inválidas.")));
    }
}
