package ru.volunteer.vkbot.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import ru.volunteer.vkbot.DTO.VkChatCreationRequest;
import ru.volunteer.vkbot.DTO.VkChatCreationResponse;
import ru.volunteer.vkbot.service.VkApiService;

import java.util.Map;

@RestController
@RequestMapping("/api/vk/chats")
public class VkChatController {

    @Value("${app.internal-api-key}")
    private String internalApiKey;

    private final VkApiService vkApiService;

    public VkChatController(VkApiService vkApiService) {
        this.vkApiService = vkApiService;
    }

    @PostMapping
    public VkChatCreationResponse createChat(
            @RequestHeader("Authorization") String apiKey,
            @RequestBody VkChatCreationRequest request) {

        if (!("Bearer "+internalApiKey).equals(apiKey)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }

        return vkApiService.createEventChat(
                request.getTitle()
        );
    }

    @PostMapping("/{peerId}/messages")
    public void sendMessage(
            @RequestHeader("Authorization") String apiKey,
            @PathVariable Long peerId,
            @RequestBody Map<String, String> request) {

        if (!("Bearer " + internalApiKey).equals(apiKey)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }

        String message = request.get("message");

        if (peerId == null || peerId <= 0
                || message == null || message.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }

        vkApiService.sendMessage(peerId, message);
    }
}