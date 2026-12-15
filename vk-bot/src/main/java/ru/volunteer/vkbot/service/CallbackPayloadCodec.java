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

    public Optional<BotAction> decode(JsonNode payload) {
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

            return BotAction.fromCode(actionNode.asText());
        } catch (Exception exception) {
            log.warn("Некорректный payload: {} ({})", payload, exception.getMessage());
            return Optional.empty();
        }
    }
}
