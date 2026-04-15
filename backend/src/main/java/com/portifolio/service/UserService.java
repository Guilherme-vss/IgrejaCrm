package com.portifolio.service;

import com.portifolio.dto.RegisterRequest;
import com.portifolio.model.User;
import com.portifolio.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Locale;
import java.util.Optional;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    public User registerUser(User user) {
        user.setSenha(passwordEncoder.encode(user.getSenha()));
        return userRepository.save(user);
    }

    private static String normalizeEmail(String email) {
        if (email == null) {
            return "";
        }
        return email.trim().toLowerCase(Locale.ROOT);
    }

    public Optional<User> authenticate(String email, String senha) {
        String em = normalizeEmail(email);
        if (em.isEmpty()) {
            return Optional.empty();
        }
        Optional<User> user = userRepository.findByEmailIgnoreCase(em);
        if (user.isPresent() && passwordEncoder.matches(senha, user.get().getSenha())) {
            return user;
        }
        return Optional.empty();
    }

    public boolean existsByEmail(String email) {
        String em = normalizeEmail(email);
        return !em.isEmpty() && userRepository.findByEmailIgnoreCase(em).isPresent();
    }

    public Optional<User> findByEmail(String email) {
        String em = normalizeEmail(email);
        if (em.isEmpty()) {
            return Optional.empty();
        }
        return userRepository.findByEmailIgnoreCase(em);
    }

    public User registerFromDto(RegisterRequest req) {
        if (existsByEmail(req.getEmail())) {
            throw new IllegalArgumentException("E-mail já cadastrado.");
        }
        User user = new User();
        user.setNome(req.getNome());
        user.setEmail(normalizeEmail(req.getEmail()));
        user.setSenha(passwordEncoder.encode(req.getSenha()));
        user.setBirthDate(req.getBirthDate());
        String photoUrl = req.getPhotoUrl();
        if (photoUrl != null) {
            photoUrl = photoUrl.trim();
            if (photoUrl.isBlank()) {
                photoUrl = null;
            }
        }
        user.setPhotoUrl(photoUrl);
        user.setRole("MEMBER"); // Default role
        return userRepository.save(user);
    }
}
