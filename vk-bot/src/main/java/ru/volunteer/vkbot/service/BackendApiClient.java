package ru.volunteer.vkbot.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import ru.volunteer.vkbot.DTO.AwardEventRequest;
import ru.volunteer.vkbot.DTO.BotEventParticipantResponse;
import ru.volunteer.vkbot.DTO.BotEventResponse;

import java.util.List;

@Service
public class BackendApiClient {

    private final RestClient restClient;

    public BackendApiClient(
            @Value("${backend.api.url}") String backendUrl,
            @Value("${backend.api.key}") String apiKey
    ) {
        this.restClient = RestClient.builder()
                .baseUrl(backendUrl)
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                .build();
    }
    public List<BotEventResponse> getEventsAwaitingPoints() {
        BotEventResponse[] response = restClient.get()
                .uri("/api/internal/vk/events")
                .retrieve()
                .body(BotEventResponse[].class);

        return response == null ? List.of() : List.of(response);
    }
    public List<BotEventParticipantResponse> getEventParticipants(Long eventId) {
        BotEventParticipantResponse[] response = restClient.get()
                .uri("/api/internal/vk/events/{eventId}/participants", eventId)
                .retrieve()
                .body(BotEventParticipantResponse[].class);

        return response == null ? List.of() : List.of(response);
    }
    public void awardEventPoints(Long eventId, List<Long> attendedUserIds) {
        AwardEventRequest request = new AwardEventRequest(attendedUserIds);

        restClient.post()
                .uri("/api/internal/vk/events/{eventId}/award", eventId)
                .body(request)
                .retrieve()
                .toBodilessEntity();
    }
}