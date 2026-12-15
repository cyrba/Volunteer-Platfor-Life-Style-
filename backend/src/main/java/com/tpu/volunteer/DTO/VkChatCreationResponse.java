package com.tpu.volunteer.DTO;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class VkChatCreationResponse {
    private String inviteLink;
    private Long chatId;
    private Long peerId;
}