package com.tpu.volunteer.controller;

import com.tpu.volunteer.DTO.*;
import com.tpu.volunteer.repository.UserRepository;
import com.tpu.volunteer.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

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
    @GetMapping("/me")
    public ProfileResponse getProfile() {
        return authService.getProfile();
    }
    @PatchMapping(value = "/me", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.OK)
    public ProfileResponse updateProfile(
            @ModelAttribute UpdateProfileRequest request,
            @RequestParam(value = "photo", required = false) MultipartFile photo) {
        return authService.updateProfile(request, photo);
    }

}
