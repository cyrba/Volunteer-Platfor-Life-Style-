package ru.volunteer.vkbot.keyboard;

import java.util.List;

public record VkKeyboard(boolean inline, List<List<Button>> buttons) {

    public record Button(Action action, String color) {
    }

    public record Action(String type, String label, String payload) {
    }

    public static Button callback(String label, String payload, String color) {
        return new Button(new Action("callback", label, payload), color);
    }
}
