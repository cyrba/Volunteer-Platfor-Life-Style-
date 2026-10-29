package com.tpu.volunteer.service;

import com.tpu.volunteer.DTO.LoginRequest;
import com.tpu.volunteer.DTO.LoginResponse;
import com.tpu.volunteer.DTO.RegisterRequest;
import com.tpu.volunteer.DTO.ResponseAlarm;
import com.tpu.volunteer.config.SecurityConfig;
import com.tpu.volunteer.entity.User;
import com.tpu.volunteer.exception.EmailAlreadyExistsException;
import com.tpu.volunteer.repository.UserRepository;
import com.tpu.volunteer.security.JwtService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, SecurityConfig securityConfig, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }
    public ResponseEntity<ResponseAlarm> registerUser(RegisterRequest request){
        //Метод регистрации пользователя и внесение его в базу
        if (userRepository.existsByEmail(request.getEmail())) //Не может быть одинаковых Email
    {
        throw new EmailAlreadyExistsException("Email уже зарегистрирован");
        }
        String hashPassword = passwordEncoder.encode(request.getPassword());//Хэширование пароля
        User user = new User(
                request.getName(),
                request.getSurname(),
                request.getEmail(),
                hashPassword,
                "VOLUNTEER"
        );

        userRepository.save(user);
        return ResponseEntity.ok(
                new ResponseAlarm("Регистрация успешна")
        );


    }
    public LoginResponse loginUser(LoginRequest request){
        //Метод входа пользователя
       User user = userRepository.findByEmail(request.getEmail()).
               orElseThrow(()  -> new RuntimeException("Неверный Email или пароль"));
       if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())){
           throw new RuntimeException("Неверный Email или пароль");
           //Проверка пароля через .matches
       }
       String token = jwtService.generateToken(user);
       //Генерируем Jwt по информации из базы данных
        return new LoginResponse(token);
    }
}
