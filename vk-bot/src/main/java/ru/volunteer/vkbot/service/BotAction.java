package ru.volunteer.vkbot.service;

import java.util.Arrays;
import java.util.Optional;

public enum BotAction {
    EVENTS("events"),
    EVENTS_PAGE("events_page"),
    HELP("help"),
    SELECT_EVENT("select_event"),
    TOGGLE_PARTICIPANT("toggle_participant"),
    AWARD_POINTS("award_points"),
    CANCEL("cancel"),
    PARTICIPANTS_PAGE("participants_page");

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
