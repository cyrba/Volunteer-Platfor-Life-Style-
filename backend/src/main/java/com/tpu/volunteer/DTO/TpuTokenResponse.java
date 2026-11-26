package com.tpu.volunteer.DTO;

import com.fasterxml.jackson.annotation.JsonProperty;

public record TpuTokenResponse(
        @JsonProperty("access_token")
        String accessToken,

        @JsonProperty("refresh_token")
        String refreshToken,

        @JsonProperty("expires_in")
        Long expiresIn
) {
}