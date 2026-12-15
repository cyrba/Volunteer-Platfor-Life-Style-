package com.tpu.volunteer.DTO;

import lombok.Getter;

@Getter
public class JoinEventResponse {
    private final String vkInviteLink;

    public JoinEventResponse(String vkInviteLink) {
        this.vkInviteLink = vkInviteLink;
    }
}
