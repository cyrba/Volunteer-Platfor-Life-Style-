package com.tpu.volunteer.DTO;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
@Getter
public class LoginRequest {
    @NotBlank(message = "Email не может быть пустым")
    @Email(message = "Некорректный email")
    private String email;
    @NotBlank(message = "Пароль не может быть пустым")
    private String password;

}
