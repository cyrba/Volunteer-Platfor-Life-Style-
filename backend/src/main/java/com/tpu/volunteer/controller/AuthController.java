
package com.tpu.volunteer.controller;

import com.tpu.volunteer.DTO.*;
import com.tpu.volunteer.service.AuthService;
import com.tpu.volunteer.service.TpuOAuthService;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseCookie;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.view.RedirectView;

import java.time.Duration;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final TpuOAuthService tpuOAuthService;

    private final String frontendUrl;
    private final boolean cookieSecure;
    private final long jwtExpirationMs;
    private final boolean tpuAuthEnabled;

    public AuthController(
            AuthService authService,
            TpuOAuthService tpuOAuthService,
            @Value("${app.frontend.url}") String frontendUrl,
            @Value("${app.auth.cookie-secure}") boolean cookieSecure,
            @Value("${jwt.expiration-ms}") long jwtExpirationMs,
            @Value("${app.auth.tpu-enabled:false}") boolean tpuAuthEnabled
    ) {
        this.authService = authService;
        this.tpuOAuthService = tpuOAuthService;
        this.frontendUrl = frontendUrl;
        this.cookieSecure = cookieSecure;
        this.jwtExpirationMs = jwtExpirationMs;
        this.tpuAuthEnabled = tpuAuthEnabled;
    }

    private void requireTpuAuth() {
        if (!tpuAuthEnabled) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "TPU авторизация отключена"
            );
        }
    }

    private void requireRegularAuth() {
        if (tpuAuthEnabled) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Обычная авторизация отключена"
            );
        }
    }

    @PostMapping("/register")
    public void register(@Valid @RequestBody RegisterRequest request) {
        requireRegularAuth();
        authService.registerUser(request);
    }

    @PostMapping("/login")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void login(
            @Valid @RequestBody LoginRequest request,
            HttpServletResponse response
    ) {
        requireRegularAuth();

        LoginResponse loginResponse = authService.loginUser(request);

        ResponseCookie jwtCookie = ResponseCookie.from("JWT", loginResponse.getToken())
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite("Lax")
                .path("/")
                .maxAge(Duration.ofMillis(jwtExpirationMs))
                .build();

        response.addHeader(HttpHeaders.SET_COOKIE, jwtCookie.toString());
    }
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletResponse response) {
        ResponseCookie jwtCookie = ResponseCookie.from("JWT", "")
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite("Lax")
                .path("/")
                .maxAge(Duration.ZERO)
                .build();

        response.addHeader(HttpHeaders.SET_COOKIE, jwtCookie.toString());
    }
    @GetMapping("/me")
    public ProfileResponse getProfile() {
        return authService.getProfile();
    }

    @PatchMapping(value = "/me", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.OK)
    public ProfileResponse updateProfile(
            @ModelAttribute UpdateProfileRequest request,
            @RequestParam(value = "photo", required = false) MultipartFile photo
    ) {
        return authService.updateProfile(request, photo);
    }

    @GetMapping("/tpu")
    public RedirectView loginWithTpu(HttpSession session) {
        requireTpuAuth();

        String state = UUID.randomUUID().toString();
        session.setAttribute("tpu_oauth_state", state);
        String authorizationUrl = tpuOAuthService.buildAuthorizationUrl(state);

        return new RedirectView(authorizationUrl);
    }
    @GetMapping("/admin-access")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void checkAdminAccess() {
    }
    @GetMapping("/tpu/callback")
    public RedirectView tpuCallback(
            @RequestParam String code,
            @RequestParam String state,
            HttpSession session,
            HttpServletResponse response
    ) {
        requireTpuAuth();
        String savedState = (String) session.getAttribute("tpu_oauth_state");
        if (savedState == null || !savedState.equals(state)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Некорректный state"
            );
        }

        session.removeAttribute("tpu_oauth_state");
        TpuTokenResponse tpuToken = tpuOAuthService.exchangeCode(code, state);

        if (tpuToken == null
                || tpuToken.accessToken() == null
                || tpuToken.accessToken().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Некорректный ответ TPU OAuth"
            );
        }

        TpuUserResponse tpuUser =
                tpuOAuthService.getUserInfo(tpuToken.accessToken());

        if (tpuUser == null
                || tpuUser.userId() == null
                || tpuUser.userId() <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Некорректный ответ TPU OAuth"
            );
        }

        String jwt = authService.loginWithTpu(tpuUser);
        ResponseCookie jwtCookie = ResponseCookie.from("JWT", jwt)
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite("Lax")
                .path("/")
                .maxAge(Duration.ofMillis(jwtExpirationMs))
                .build();

        response.addHeader(HttpHeaders.SET_COOKIE, jwtCookie.toString());

        return new RedirectView(frontendUrl);
    }
}
