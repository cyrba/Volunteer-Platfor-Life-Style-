
package com.tpu.volunteer.service;

import com.tpu.volunteer.DTO.*;
import com.tpu.volunteer.config.SecurityConfig;
import com.tpu.volunteer.entity.User;
import com.tpu.volunteer.exception.ResourceConflictException;
import com.tpu.volunteer.exception.ResourceNotFoundException;
import com.tpu.volunteer.exception.InvalidCredentialsException;
import com.tpu.volunteer.exception.InvalidInputException;
import com.tpu.volunteer.repository.EventParticipantRepository;
import com.tpu.volunteer.repository.PointsTransactionRepository;
import com.tpu.volunteer.repository.UserRepository;
import com.tpu.volunteer.security.JwtService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final EventParticipantRepository eventParticipantRepository;
    private final FileStorageService fileStorageService;
    private final PointsTransactionRepository pointsTransactionRepository;

    public AuthService(UserRepository userRepository, SecurityConfig securityConfig, PasswordEncoder passwordEncoder, JwtService jwtService, EventParticipantRepository eventParticipantRepository, FileStorageService fileStorageService, PointsTransactionRepository pointsTransactionRepository) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.eventParticipantRepository = eventParticipantRepository;
        this.fileStorageService = fileStorageService;
        this.pointsTransactionRepository = pointsTransactionRepository;
    }

    public ResponseEntity<ResponseAlarm> registerUser(RegisterRequest request) {
        //Метод регистрации пользователя и внесение его в базу
        if (userRepository.existsByEmail(request.getEmail())) //Не может быть одинаковых Email
        {
            throw new ResourceConflictException("Email уже зарегистрирован");
        }
        String hashPassword = passwordEncoder.encode(request.getPassword());//Хэширование пароля
        User user = new User(
                request.getEmail(),
                hashPassword,
                "VOLUNTEER"
        );

        userRepository.save(user);
        return ResponseEntity.ok(
                new ResponseAlarm("Регистрация успешна")
        );


    }

    public LoginResponse loginUser(LoginRequest request) {
        //Метод входа пользователя
        User user = userRepository.findByEmail(request.getEmail()).
                orElseThrow(() -> new InvalidCredentialsException("Неверный Email или пароль"));
        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new InvalidCredentialsException("Неверный Email или пароль");
            //Проверка пароля через .matches
        }
        String token = jwtService.generateToken(user);
        //Генерируем Jwt по информации из базы данных
        return new LoginResponse(token);
    }

    private User getCurrentUser() {
        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null ||
                !authentication.isAuthenticated() ||
                "anonymousUser".equals(authentication.getName())) {
            throw new ResourceNotFoundException("Пользователь не авторизован");
        }
        Long userId;
        try {
            userId = Long.parseLong(authentication.getName());
        } catch (NumberFormatException exception) {
            throw new ResourceNotFoundException("Некорректный ID пользователя");
        }
        return userRepository.findById(userId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Пользователь не найден"));
    }

    @Transactional(readOnly = true)
    public ProfileResponse getProfile() {
        User user = getCurrentUser();
        return new ProfileResponse(
                user,
                getMyEvents(user.getId()),
                getRecentPointsTransactions(user.getId())
        );
    }

    @Transactional
    public ProfileResponse updateProfile(UpdateProfileRequest request, MultipartFile photo) {
        User user = getCurrentUser();
        user.updateProfile(request);
        if (photo != null && !photo.isEmpty()) {
            String oldPhotoPath = user.getPhotoPath();

            String newPhotoPath = fileStorageService.saveProfileImage(photo);

            user.setPhotoPath(newPhotoPath);

            if (oldPhotoPath != null) {
                TransactionSynchronizationManager.registerSynchronization(
                        new TransactionSynchronization() {
                            @Override
                            public void afterCommit() {
                                fileStorageService.deleteImage(oldPhotoPath);
                            }
                        }
                );
            }
        }
        return new ProfileResponse(
                user,
                getMyEvents(user.getId()),
                getRecentPointsTransactions(user.getId())
        );
    }

    private List<ProfileEventResponse> getMyEvents(Long userId) {
        var participants = eventParticipantRepository.findAllByUserId(userId);

        if (participants.isEmpty()) {
            return List.of();
        }

        Map<Long, Long> participantCounts =
                eventParticipantRepository.countParticipantsByEventIds(
                                participants.stream()
                                        .map(participant -> participant.getEvent().getId())
                                        .toList()
                        )
                        .stream()
                        .collect(Collectors.toMap(
                                row -> (Long) row[0],
                                row -> (Long) row[1]
                        ));

        return participants.stream()
                .map(participant -> {
                    var event = participant.getEvent();

                    return new ProfileEventResponse(
                            event,
                            participantCounts.getOrDefault(event.getId(), 0L)
                    );
                })
                .toList();
    }
    private List<PointsTransactionResponse> getRecentPointsTransactions(Long userId) {
        return pointsTransactionRepository
                .findTop4ByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(transaction -> new PointsTransactionResponse(
                        transaction.getCreatedAt(),
                        transaction.getEvent().getTitle(),
                        transaction.getAmount()
                ))
                .toList();
    }
    @Transactional
    public String loginWithTpu(TpuUserResponse tpuUser) {
        if (tpuUser == null
                || tpuUser.userId() == null
                || tpuUser.userId() <= 0) {
            throw new InvalidInputException(
                    "Некорректные данные пользователя TPU"
            );
        }

        String tpuUserId = String.valueOf(tpuUser.userId());

        User user = userRepository.findByTpuUserId(tpuUserId)
                .orElseGet(() -> {
                    User newUser = new User(
                            tpuUserId,
                            tpuUser.email(),
                            tpuUser.firstName(),
                            tpuUser.lastName(),
                            "VOLUNTEER"
                    );

                    return userRepository.save(newUser);
                });

        return jwtService.generateToken(user);
    }

}
