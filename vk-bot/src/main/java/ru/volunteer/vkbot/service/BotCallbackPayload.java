package ru.volunteer.vkbot.service;

public record BotCallbackPayload(
        BotAction action,
        Long eventId,
        Long userId,
        Integer page
) {
}