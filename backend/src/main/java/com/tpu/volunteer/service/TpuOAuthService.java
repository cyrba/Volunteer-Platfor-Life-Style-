package com.tpu.volunteer.service;

import com.tpu.volunteer.DTO.TpuTokenResponse;
import com.tpu.volunteer.DTO.TpuUserResponse;
import com.tpu.volunteer.config.TpuOAuthProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.net.http.HttpClient;
import java.time.Duration;

@Service
public class TpuOAuthService {

    private static final Logger log =
            LoggerFactory.getLogger(TpuOAuthService.class);

    private static final String TPU_ERROR_MESSAGE =
            "Ошибка взаимодействия с TPU OAuth";

    private final TpuOAuthProperties properties;
    private final RestClient restClient;

    public TpuOAuthService(
            TpuOAuthProperties properties,
            @Value("${tpu.oauth.connect-timeout}") Duration connectTimeout,
            @Value("${tpu.oauth.read-timeout}") Duration readTimeout
    ) {
        this.properties = properties;

        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(connectTimeout)
                .build();

        JdkClientHttpRequestFactory requestFactory =
                new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(readTimeout);

        this.restClient = RestClient.builder()
                .requestFactory(requestFactory)
                .build();
    }

    public String buildAuthorizationUrl(String state) {
        return UriComponentsBuilder
                .fromUriString(properties.authorizeUrl())
                .queryParam("client_id", properties.clientId())
                .queryParam("redirect_uri", properties.redirectUri())
                .queryParam("response_type", "code")
                .queryParam("state", state)
                .build()
                .encode()
                .toUriString();
    }
    public TpuTokenResponse exchangeCode(String code, String state) {
        URI uri = UriComponentsBuilder
                .fromUriString(properties.tokenUrl())
                .queryParam("client_id", properties.clientId())
                .queryParam("client_secret", properties.clientSecret())
                .queryParam("code", code)
                .queryParam("state", state)
                .queryParam("grant_type", "authorization_code")
                .queryParam("redirect_uri", properties.redirectUri())
                .build()
                .encode()
                .toUri();

        try {
            TpuTokenResponse response = restClient.get()
                    .uri(uri)
                    .retrieve()
                    .body(TpuTokenResponse.class);

            if (response == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        TPU_ERROR_MESSAGE
                );
            }

            return response;
        } catch (RestClientException e) {
            log.warn("TPU OAuth token request failed: {}",
                    e.getClass().getSimpleName());

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    TPU_ERROR_MESSAGE
            );
        }
    }
    public TpuUserResponse getUserInfo(String accessToken) {
        try {
            TpuUserResponse response = restClient.get()
                    .uri(properties.userUrl())
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                    .retrieve()
                    .body(TpuUserResponse.class);

            if (response == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        TPU_ERROR_MESSAGE
                );
            }

            return response;
        } catch (RestClientException e) {
            log.warn("TPU OAuth user info request failed: {}",
                    e.getClass().getSimpleName());

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    TPU_ERROR_MESSAGE
            );
        }
    }
}