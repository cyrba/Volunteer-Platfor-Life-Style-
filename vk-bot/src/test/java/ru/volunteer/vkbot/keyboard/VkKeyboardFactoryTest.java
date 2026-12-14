package ru.volunteer.vkbot.keyboard;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class VkKeyboardFactoryTest {

    private final ObjectMapper objectMapper = JsonMapper.builder().build();

    @Test
    void mainMenuContainsTwoCallbackButtons() throws Exception {
        VkKeyboardFactory factory = new VkKeyboardFactory(objectMapper);

        JsonNode keyboard = objectMapper.readTree(factory.mainMenu());

        assertTrue(keyboard.get("inline").asBoolean());
        assertEquals(2, keyboard.get("buttons").size());

        JsonNode eventsAction = keyboard.get("buttons").get(0).get(0).get("action");
        assertEquals("callback", eventsAction.get("type").asText());
        assertEquals("Мои мероприятия", eventsAction.get("label").asText());
        assertEquals("events",
                objectMapper.readTree(eventsAction.get("payload").asText()).get("a").asText());

        JsonNode helpAction = keyboard.get("buttons").get(1).get(0).get("action");
        assertEquals("callback", helpAction.get("type").asText());
        assertEquals("Помощь", helpAction.get("label").asText());
        assertEquals("help",
                objectMapper.readTree(helpAction.get("payload").asText()).get("a").asText());
    }
}
