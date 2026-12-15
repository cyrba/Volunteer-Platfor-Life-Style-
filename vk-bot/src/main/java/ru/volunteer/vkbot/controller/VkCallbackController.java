package ru.volunteer.vkbot.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import ru.volunteer.vkbot.DTO.VkCallbackRequest;
import ru.volunteer.vkbot.service.VkCallbackService;

@RestController
@RequestMapping("/vk/callback")
public class VkCallbackController {
    private final VkCallbackService vkCallbackService;


    public VkCallbackController(VkCallbackService vkCallbackService) {
        this.vkCallbackService = vkCallbackService;
    }

    @PostMapping
    public String onCallback(@RequestBody VkCallbackRequest request) {

        if ("confirmation".equals(request.getType())) {
            if (!vkCallbackService.checkGroupId(request.getGroup_id())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN);
            }

            return vkCallbackService.processEvent(request);
        }

        if (!vkCallbackService.checkSecret(request.getSecret())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }

        if (!vkCallbackService.checkGroupId(request.getGroup_id())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }

        return vkCallbackService.processEvent(request);
    }
}
