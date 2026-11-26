package com.tpu.volunteer.DTO;

import com.fasterxml.jackson.annotation.JsonProperty;

public record TpuUserResponse(
        @JsonProperty("user_id")
        Long userId,

        @JsonProperty("lichnost_id")
        Long lichnostId,

        @JsonProperty("full_name")
        String fullName,

        @JsonProperty("first_name")
        String firstName,

        @JsonProperty("last_name")
        String lastName,

        @JsonProperty("patronymic")
        String patronymic,

        String email,

        String login
) {
}