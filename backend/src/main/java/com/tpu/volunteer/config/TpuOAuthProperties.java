package com.tpu.volunteer.config;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties(prefix = "tpu.oauth")
public record TpuOAuthProperties(
        @NotBlank String clientId,
        @NotBlank String clientSecret,
        @NotBlank String redirectUri,
        @NotBlank String authorizeUrl,
        @NotBlank String tokenUrl,
        @NotBlank String userUrl,
        @NotBlank String checkTokenUrl
) {
}