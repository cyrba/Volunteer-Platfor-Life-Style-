package com.tpu.volunteer.service;

import com.tpu.volunteer.DTO.TpuTokenResponse;
import com.tpu.volunteer.DTO.TpuUserResponse;
import com.tpu.volunteer.config.TpuOAuthProperties;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;

@Service
public class TpuOAuthService {

    private final TpuOAuthProperties properties;
    private final RestClient restClient;

    public TpuOAuthService(TpuOAuthProperties properties) {
        this.properties = properties;
        this.restClient = RestClient.create();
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

        return restClient.get()
                .uri(uri)
                .retrieve()
                .body(TpuTokenResponse.class);
    }
    public TpuUserResponse getUserInfo(String accessToken) {
        return restClient.get()
                .uri(properties.userUrl())
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                .retrieve()
                .body(TpuUserResponse.class);
    }
}