package ru.volunteer.vkbot.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.Optional;

@Component
public class CallbackPayloadCodec {

    private static final Logger log = LoggerFactory.getLogger(CallbackPayloadCodec.class);

    private final ObjectMapper objectMapper;

    public CallbackPayloadCodec(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public Optional<BotCallbackPayload> decodePayload(JsonNode payload) {
        if (payload == null || payload.isNull()) {
            return Optional.empty();
        }

        try {
            JsonNode payloadObject = payload.isTextual()
                    ? objectMapper.readTree(payload.asText())
                    : payload;

            if (!payloadObject.isObject()) {
                return Optional.empty();
            }

            JsonNode actionNode = payloadObject.get("a");

            if (actionNode == null || !actionNode.isTextual()) {
                return Optional.empty();
            }

            Optional<BotAction> action = BotAction.fromCode(actionNode.asText());

            if (action.isEmpty()) {
                return Optional.empty();
            }

            Long eventId = readLong(payloadObject.get("eventId"));
            Long userId = readLong(payloadObject.get("userId"));

            return Optional.of(new BotCallbackPayload(
                    action.get(),
                    eventId,
                    userId,
                    readInteger(payloadObject.get("page")))
            );

        } catch (Exception exception) {
            log.warn("Некорректный payload: {} ({})", payload, exception.getMessage());
            return Optional.empty();
        }
    }

    private Long readLong(JsonNode node) {
        if (node == null || !node.isIntegralNumber() || !node.canConvertToLong()) {
            return null;
        }

        return node.longValue();
    }
    private Integer readInteger(JsonNode node) {
        return node != null && node.isIntegralNumber() && node.canConvertToInt()
                ? node.asInt()
                : null;
    }
}
