
package com.tpu.volunteer.config;

import com.tpu.volunteer.security.InternalApiKeyFilter;
import com.tpu.volunteer.security.JwtAuthenticationFilter;
import com.tpu.volunteer.security.JwtService;
import com.tpu.volunteer.service.UserDetailsServiceImpl;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
public class SecurityConfig {
    @Bean
    public FilterRegistrationBean<InternalApiKeyFilter> internalFilterRegistration(
            InternalApiKeyFilter filter
    ) {
        FilterRegistrationBean<InternalApiKeyFilter> registration =
                new FilterRegistrationBean<>(filter);

        registration.setEnabled(false);

        return registration;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtService jwtService,
            UserDetailsServiceImpl userDetailsService,
            InternalApiKeyFilter internalApiKeyFilter
    ) throws Exception {

        JwtAuthenticationFilter jwtFilter =
                new JwtAuthenticationFilter(jwtService, userDetailsService);

        http
                .csrf(csrf -> csrf.disable())

                .cors(org.springframework.security.config.Customizer.withDefaults())

                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )
                .exceptionHandling(exception -> exception
                        .authenticationEntryPoint((request, response, authException) ->
                                response.sendError(HttpServletResponse.SC_UNAUTHORIZED)
                        )
                        .accessDeniedHandler((request, response, accessDeniedException) ->
                                response.sendError(HttpServletResponse.SC_FORBIDDEN)
                        )
                )

                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.POST, "/api/events")
                        .hasRole("ORGANIZER")

                        .requestMatchers(HttpMethod.PUT, "/api/events/**")
                        .hasRole("ORGANIZER")
                        .requestMatchers(HttpMethod.PATCH, "/api/events/**")
                        .hasRole("ORGANIZER")

                        .requestMatchers(HttpMethod.DELETE, "/api/events/*/join")
                        .hasRole("VOLUNTEER")

                        .requestMatchers(HttpMethod.DELETE, "/api/events/**")
                        .hasRole("ORGANIZER")

                        .requestMatchers(HttpMethod.POST, "/api/events/*/join")
                        .hasRole("VOLUNTEER")

                        .requestMatchers(HttpMethod.GET, "/api/events/*/participants")
                        .hasRole("ORGANIZER")
                        .requestMatchers(HttpMethod.GET, "/api/auth/admin-access")
                        .hasRole("ORGANIZER")

                        .requestMatchers(HttpMethod.DELETE, "/api/events/*/participants/*")
                        .hasRole("ORGANIZER")
                        .requestMatchers("/api/auth/me").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/auth/logout").authenticated()

                        .anyRequest().permitAll()
                )
                .addFilterBefore(internalApiKeyFilter, UsernamePasswordAuthenticationFilter.class)
                .addFilterAfter(jwtFilter, InternalApiKeyFilter.class);


        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}