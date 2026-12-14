package ru.volunteer.vkbot.DTO;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import tools.jackson.databind.JsonNode;

@Getter
@Setter
@NoArgsConstructor
public class VkMessageObject {

    private VkMessage message;

    @JsonProperty("user_id")
    private Long userId;

    @JsonProperty("peer_id")
    private Long peerId;

    @JsonProperty("event_id")
    private String eventId;

    private JsonNode payload;

    @JsonProperty("conversation_message_id")
    private Long conversationMessageId;

}
