package ru.volunteer.vkbot.service;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CallbackPayloadCodecTest {

    private final ObjectMapper objectMapper = JsonMapper.builder().build();
    private final CallbackPayloadCodec codec = new CallbackPayloadCodec(objectMapper);

    @Test
    void decodesObjectPayload() {
        JsonNode payload = objectMapper.readTree("{\"a\":\"events\"}");

        assertEquals(
                Optional.of(BotAction.EVENTS),
                codec.decodePayload(payload).map(BotCallbackPayload::action)
        );
    }

    @Test
    void decodesTextPayload() {
        JsonNode payload = objectMapper.valueToTree("{\"a\":\"help\"}");

        assertEquals(
                Optional.of(BotAction.HELP),
                codec.decodePayload(payload).map(BotCallbackPayload::action)
        );
    }

    @Test
    void decodesPageAndIds() {
        JsonNode payload = objectMapper.readTree(
                "{\"a\":\"toggle_participant\",\"eventId\":10,\"userId\":20,\"page\":2}"
        );

        BotCallbackPayload decoded = codec.decodePayload(payload).orElseThrow();

        assertEquals(BotAction.TOGGLE_PARTICIPANT, decoded.action());
        assertEquals(10L, decoded.eventId());
        assertEquals(20L, decoded.userId());
        assertEquals(2, decoded.page());
    }

    @Test
    void rejectsUnknownAction() {
        JsonNode payload = objectMapper.readTree("{\"a\":\"unknown\"}");

        assertTrue(codec.decodePayload(payload).isEmpty());
    }

    @Test
    void rejectsInvalidJson() {
        JsonNode payload = objectMapper.valueToTree("not-json");

        assertTrue(codec.decodePayload(payload).isEmpty());
    }

    @Test
    void rejectsMissingPayload() {
        assertTrue(codec.decodePayload(null).isEmpty());
    }
}
