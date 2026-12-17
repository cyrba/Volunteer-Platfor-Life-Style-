package ru.volunteer.vkbot.keyboard;

import org.junit.jupiter.api.Test;
import ru.volunteer.vkbot.DTO.BotEventParticipantResponse;
import ru.volunteer.vkbot.DTO.BotEventResponse;
import ru.volunteer.vkbot.session.EventConfirmationSession;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.IntStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class VkKeyboardFactoryTest {

    private final ObjectMapper objectMapper = JsonMapper.builder().build();
    private final VkKeyboardFactory factory = new VkKeyboardFactory(objectMapper);

    @Test
    void mainMenuContainsTwoCallbackButtons() {
        JsonNode keyboard = read(factory.mainMenu());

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

    @Test
    void eventsKeyboardsStayWithinInlineLimits() {
        for (int count : List.of(0, 1, 5, 6, 10, 11)) {
            List<BotEventResponse> events = IntStream.range(0, count)
                    .mapToObj(i -> new BotEventResponse(
                            (long) i,
                            "Очень длинное название мероприятия номер " + i,
                            LocalDateTime.now(),
                            2_000_000_000L + i
                    ))
                    .toList();

            int totalPages = VkKeyboardFactory.totalPages(
                    events.size(),
                    VkKeyboardFactory.EVENTS_PAGE_SIZE
            );

            for (int page = 0; page < totalPages; page++) {
                assertInlineLimits(read(factory.eventsKeyboard(events, page)));
            }
        }
    }

    @Test
    void participantsKeyboardsStayWithinInlineLimits() {
        for (int count : List.of(0, 1, 4, 5, 10, 11)) {
            List<BotEventParticipantResponse> participants = new ArrayList<>();

            for (int i = 0; i < count; i++) {
                participants.add(new BotEventParticipantResponse(
                        (long) i,
                        "Очень длинное имя участника " + i,
                        "Очень длинная фамилия " + i,
                        i % 2 == 0
                ));
            }

            EventConfirmationSession session = new EventConfirmationSession(
                    1L,
                    1L,
                    10L,
                    participants
            );

            int totalPages = VkKeyboardFactory.totalPages(
                    participants.size(),
                    VkKeyboardFactory.PARTICIPANTS_PAGE_SIZE
            );

            for (int page = 0; page < totalPages; page++) {
                session.setCurrentPage(page);
                assertInlineLimits(read(factory.participantsKeyboard(session)));
            }
        }
    }

    private JsonNode read(String json) {
        return objectMapper.readTree(json);
    }

    private void assertInlineLimits(JsonNode keyboard) {
        assertTrue(keyboard.get("inline").asBoolean());

        JsonNode rows = keyboard.get("buttons");

        assertTrue(rows.size() <= VkKeyboard.MAX_INLINE_ROWS,
                "Слишком много рядов: " + rows.size());

        int buttons = 0;

        for (JsonNode row : rows) {
            assertTrue(row.size() <= VkKeyboard.MAX_BUTTONS_PER_ROW);
            buttons += row.size();

            for (JsonNode button : row) {
                String label = button.get("action").get("label").asText();
                assertTrue(label.length() <= 40,
                        "Слишком длинная подпись: " + label.length());
            }
        }

        assertTrue(buttons <= VkKeyboard.MAX_INLINE_BUTTONS,
                "Слишком много кнопок: " + buttons);
    }
}
