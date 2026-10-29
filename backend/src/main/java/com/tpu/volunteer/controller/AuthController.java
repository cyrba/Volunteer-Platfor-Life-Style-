package com.tpu.volunteer.controller;

import com.tpu.volunteer.DTO.LoginRequest;
import com.tpu.volunteer.DTO.LoginResponse;
import com.tpu.volunteer.DTO.RegisterRequest;
import com.tpu.volunteer.repository.UserRepository;
import com.tpu.volunteer.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final UserRepository userRepository;

    public AuthController(AuthService authService, UserRepository userRepository) {
        this.authService = authService;
        this.userRepository = userRepository;
    }

    @PostMapping("/register") //Обработка запроса на регистрация
    public void register(@Valid @RequestBody RegisterRequest request) {
        authService.registerUser(request);
    }
    @PostMapping("/login") //Обработка запроса на вход
    public LoginResponse login(@Valid @RequestBody LoginRequest request){
        return  authService.loginUser(request);
    }
}
