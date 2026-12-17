package com.tpu.volunteer.service;

import com.tpu.volunteer.DTO.VkChatCreationResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.Map;

@Service
public class VkBotClient {

    private final RestClient restClient;

    @Value("${vk.bot.url}")
    private String botUrl;

    @Value("${vk.bot.api-key}")
    private String apiKey;

    public VkBotClient() {
        this.restClient = RestClient.create();
    }

    public VkChatCreationResponse createChat(String title) {
        return restClient.post()
                .uri(botUrl + "/api/vk/chats")
                .contentType(MediaType.APPLICATION_JSON)
                .header("Authorization", "Bearer " + apiKey)
                .body(Map.of("title", title))
                .retrieve()
                .body(VkChatCreationResponse.class);
    }

    public void sendMessage(Long peerId, String message) {
        restClient.post()
                .uri(botUrl + "/api/vk/chats/{peerId}/messages", peerId)
                .contentType(MediaType.APPLICATION_JSON)
                .header("Authorization", "Bearer " + apiKey)
                .body(Map.of("message", message))
                .retrieve()
                .toBodilessEntity();
    }
}