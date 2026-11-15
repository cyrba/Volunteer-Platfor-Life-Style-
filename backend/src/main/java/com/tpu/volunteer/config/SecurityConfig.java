
package com.tpu.volunteer.config;

import com.tpu.volunteer.security.JwtAuthenticationFilter;
import com.tpu.volunteer.security.JwtService;
import com.tpu.volunteer.service.UserDetailsServiceImpl;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtService jwtService,
            UserDetailsServiceImpl userDetailsService
    ) throws Exception {

        JwtAuthenticationFilter jwtFilter =
                new JwtAuthenticationFilter(jwtService, userDetailsService);

        http
        .csrf(csrf -> csrf.disable())

        .cors(cors -> {})

        .sessionManagement(session ->
                session.sessionCreationPolicy(
                        SessionCreationPolicy.STATELESS
                )
        )

                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.POST, "/api/events").permitAll()

                        .requestMatchers(HttpMethod.PUT, "/api/events/**")
                        .hasRole("ORGANIZER")
                        .requestMatchers("/api/events/**").permitAll()

                        .requestMatchers(HttpMethod.DELETE, "/api/events/*/join")
                        .hasRole("VOLUNTEER")

                        .requestMatchers(HttpMethod.DELETE, "/api/events/**").permitAll()

                        .requestMatchers(HttpMethod.POST, "/api/events/*/join")
                        .hasRole("VOLUNTEER")

                        .anyRequest().permitAll()
                )
                .addFilterBefore(
                        jwtFilter,
                        org.springframework.security.web.authentication
                                .UsernamePasswordAuthenticationFilter.class
                );

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}