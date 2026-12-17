package ru.volunteer.vkbot.DTO;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import tools.jackson.databind.JsonNode;

@Getter
@Setter
@NoArgsConstructor
public class VkMessage {

    private Long id;

    private String text;

    private VkMessageAction action;

    private JsonNode payload;

    @JsonProperty("peer_id")
    private Long peerId;

    @JsonProperty("from_id")
    private Long fromId;

    @JsonProperty("conversation_message_id")
    private Long conversationMessageId;

    @JsonProperty("reply_message")
    private VkMessage replyMessage;

}