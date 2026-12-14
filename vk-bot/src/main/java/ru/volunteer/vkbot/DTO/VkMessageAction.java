package ru.volunteer.vkbot.DTO;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Setter
@Getter
@NoArgsConstructor
public class VkMessageAction {
    @JsonProperty("member_id")
    private Long member_id;

    private String type;
}
