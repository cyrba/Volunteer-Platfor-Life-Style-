package ru.volunteer.vkbot.service;

import java.util.Arrays;
import java.util.Optional;

public enum BotAction {
    EVENTS("events"),
    HELP("help");

    private final String code;

    BotAction(String code) {
        this.code = code;
    }

    public static Optional<BotAction> fromCode(String code) {
        return Arrays.stream(values())
                .filter(action -> action.code.equals(code))
                .findFirst();
    }
}
