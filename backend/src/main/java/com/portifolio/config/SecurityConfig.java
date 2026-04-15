package com.portifolio.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.util.matcher.AntPathRequestMatcher;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.portifolio.security.JwtAuthenticationFilter;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.addAllowedOrigin("http://localhost:3000");
        config.addAllowedOrigin("http://127.0.0.1:3000");
        config.addAllowedOriginPattern("http://localhost:*");
        config.addAllowedOriginPattern("http://127.0.0.1:*");
        config.addAllowedMethod("*");
        config.addAllowedHeader("*");
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf
                        .ignoringRequestMatchers("/api/**", "/h2-console/**"))
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .headers(headers -> headers.frameOptions(frame -> frame.sameOrigin()))
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/h2-console/**", "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html")
                        .permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/login")
                        .permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/public/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/public/mission-brief").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/church/help-config").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/events/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/events/**").hasAnyAuthority(
                                "ROLE_ADMIN", "ADMIN", "LEADER", "SECRETARIA",
                                "LIDER_LOUVOR", "LIDER_MIDIA", "LIDER_JUNIKIDS", "lider_MinisterioDança")
                        .requestMatchers(HttpMethod.PUT, "/api/events/**").hasAnyAuthority(
                                "ROLE_ADMIN", "ADMIN", "SECRETARIA",
                                "LIDER_LOUVOR", "LIDER_MIDIA", "LIDER_JUNIKIDS", "lider_MinisterioDança")
                        .requestMatchers(HttpMethod.DELETE, "/api/events/**").hasAnyAuthority("ROLE_ADMIN", "ADMIN")
                        /* PathPattern /songs/** não casa /songs sem barra final → caía em regra errada e gerava 403 */
                        .requestMatchers(
                                new AntPathRequestMatcher("/api/schedule/chat"),
                                new AntPathRequestMatcher("/api/schedule/songs"),
                                new AntPathRequestMatcher("/api/schedule/resources"),
                                new AntPathRequestMatcher("/api/schedule/library-songs")
                        )
                        .authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/schedule/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/schedule/*/confirm").authenticated() 
                        .requestMatchers(HttpMethod.POST, "/api/schedule/*/decline").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/leaders/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/social/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/cells/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/management/users").authenticated()
                        .requestMatchers("/api/admin/analytics/**").hasAnyAuthority("ROLE_ADMIN", "ADMIN")
                        .requestMatchers("/api/admin/giving/**").hasAnyAuthority("ROLE_ADMIN", "ADMIN")
                        .requestMatchers("/api/admin/**").hasAnyAuthority("ROLE_ADMIN", "ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/patrimony/item-options").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/patrimony/requests").authenticated()
                        .requestMatchers("/api/patrimony/**")
                        .hasAnyAuthority("ROLE_ADMIN", "ADMIN", "DIRETOR_PATRIMONIO")
                        .requestMatchers(HttpMethod.GET, "/api/users/birthdays").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/reports").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/reports/mine").authenticated()
                        .requestMatchers("/api/cult-reports/**").authenticated()
                        .anyRequest()
                        .authenticated())
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((request, response, authException) -> {
                            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                            response.setCharacterEncoding("UTF-8");
                            response.setContentType("application/json;charset=UTF-8");
                            response.getWriter().write("{\"message\":\"Sessão inválida ou expirada. Faça login novamente.\"}");
                        })
                        .accessDeniedHandler((request, response, accessDeniedException) -> {
                            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                            response.setCharacterEncoding("UTF-8");
                            response.setContentType("application/json;charset=UTF-8");
                            response.getWriter().write("{\"message\":\"Sem permissão para esta ação.\"}");
                        }))
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }
}
