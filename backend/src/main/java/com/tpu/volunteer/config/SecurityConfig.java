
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
import org.springframework.web.cors.CorsConfigurationSource;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtService jwtService,
            UserDetailsServiceImpl userDetailsService,
            CorsConfigurationSource corsConfigurationSource
    ) throws Exception {

        JwtAuthenticationFilter jwtFilter =
                new JwtAuthenticationFilter(jwtService, userDetailsService);

        http
                .csrf(csrf -> csrf.disable())

                .cors(cors ->
                        cors.configurationSource(corsConfigurationSource)
                )

                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )

                .authorizeHttpRequests(auth -> auth

                        // Создание мероприятия — только организатор
                        .requestMatchers(HttpMethod.POST, "/api/events")
                        .hasRole("ORGANIZER")

                        // Изменение мероприятия — только организатор
                        .requestMatchers(HttpMethod.PUT, "/api/events/**")
                        .hasRole("ORGANIZER")

                        .requestMatchers(HttpMethod.PATCH, "/api/events/**")
                        .hasRole("ORGANIZER")

                        // Отмена участия — только волонтёр
                        .requestMatchers(HttpMethod.DELETE, "/api/events/*/join")
                        .hasRole("VOLUNTEER")

                        // Удаление мероприятия — только организатор
                        .requestMatchers(HttpMethod.DELETE, "/api/events/**")
                        .hasRole("ORGANIZER")

                        // Запись на мероприятие — только волонтёр
                        .requestMatchers(HttpMethod.POST, "/api/events/*/join")
                        .hasRole("VOLUNTEER")

                        // Остальные запросы доступны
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
