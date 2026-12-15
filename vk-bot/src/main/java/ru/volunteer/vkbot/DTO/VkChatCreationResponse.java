package ru.volunteer.vkbot.DTO;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Setter
@Getter
@NoArgsConstructor
public class VkChatCreationResponse {
    private String inviteLink;
    private Long chatId;
    private Long peerId;

    public VkChatCreationResponse(String inviteLink, Long chatId, Long peerId) {
        this.inviteLink = inviteLink;
        this.chatId = chatId;
        this.peerId = peerId;
    }
}
