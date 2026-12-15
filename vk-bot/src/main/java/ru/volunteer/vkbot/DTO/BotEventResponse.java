package ru.volunteer.vkbot.DTO;

import java.time.LocalDateTime;

public record BotEventResponse(
        Long id,
        String title,
        LocalDateTime dateTime,
        Long vkPeerId
) {
}