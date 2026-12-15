package ru.volunteer.vkbot.DTO;

import java.util.List;

public record AwardEventRequest(
        List<Long> attendedUserIds
) {
}