package com.tpu.volunteer.DTO;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
public class AwardEventRequest {
    private List<Long> attendedUserIds;
}