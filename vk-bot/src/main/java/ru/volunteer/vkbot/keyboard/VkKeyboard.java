package ru.volunteer.vkbot.keyboard;

import java.util.List;

public record VkKeyboard(boolean inline, List<List<Button>> buttons) {

    public static final int MAX_INLINE_ROWS = 6;
    public static final int MAX_INLINE_BUTTONS = 10;
    public static final int MAX_CHAT_ROWS = 10;
    public static final int MAX_CHAT_BUTTONS = 40;
    public static final int MAX_BUTTONS_PER_ROW = 5;

    public VkKeyboard {
        if (buttons == null) {
            throw new IllegalArgumentException("Кнопки клавиатуры не заданы");
        }

        int rows = buttons.size();
        int buttonCount = buttons.stream()
                .mapToInt(List::size)
                .sum();
        int maxRows = inline ? MAX_INLINE_ROWS : MAX_CHAT_ROWS;
        int maxButtons = inline ? MAX_INLINE_BUTTONS : MAX_CHAT_BUTTONS;

        if (rows > maxRows || buttonCount > maxButtons) {
            throw new IllegalArgumentException("Клавиатура превышает лимиты VK");
        }

        if (buttons.stream().anyMatch(row ->
                row == null || row.isEmpty()
                        || row.size() > MAX_BUTTONS_PER_ROW)) {
            throw new IllegalArgumentException("Некорректное количество кнопок в ряду");
        }
    }

    public record Button(Action action, String color) {
    }

    public record Action(String type, String label, String payload) {
    }

    public static Button callback(String label, String payload, String color) {
        return new Button(new Action("callback", label, payload), color);
    }
}
