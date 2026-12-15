package ru.volunteer.vkbot.DTO;

public record BotEventParticipantResponse(
        Long userId,
        String name,
        String surname,
        boolean attended
) {
}