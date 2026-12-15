package ru.volunteer.vkbot.keyboard;

import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Map;

@Component
public class VkKeyboardFactory {

    private final ObjectMapper objectMapper;

    public VkKeyboardFactory(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public String mainMenu() {
        VkKeyboard keyboard = new VkKeyboard(true, List.of(
                List.of(VkKeyboard.callback("Мои мероприятия", payload("events"), "primary")),
                List.of(VkKeyboard.callback("Помощь", payload("help"), "secondary"))
        ));

        return toJson(keyboard);
    }

    private String payload(String action) {
        return toJson(Map.of("a", action));
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception exception) {
            throw new IllegalStateException("Не удалось собрать JSON клавиатуры", exception);
        }
    }
}
