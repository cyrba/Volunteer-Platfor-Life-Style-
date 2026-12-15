package ru.volunteer.vkbot.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import ru.volunteer.vkbot.DTO.VkChatCreationRequest;
import ru.volunteer.vkbot.DTO.VkChatCreationResponse;
import ru.volunteer.vkbot.service.VkApiService;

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
}