package ru.volunteer.vkbot.DTO;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Setter
@Getter
@NoArgsConstructor
public class VkCallbackRequest {
    private String secret;
    private Long group_id;
    private String type;
    private VkMessageObject object;
    private String event_id;

    public VkCallbackRequest(String type, VkMessageObject messageObject){
        this.type = type;
        this.object = messageObject;
    }

}
