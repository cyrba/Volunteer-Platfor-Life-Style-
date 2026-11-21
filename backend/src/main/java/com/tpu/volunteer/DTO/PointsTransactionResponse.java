package com.tpu.volunteer.DTO;

import lombok.Getter;

import java.time.LocalDateTime;

@Getter
public class PointsTransactionResponse {
    private final LocalDateTime createdAt;
    private final String eventTitle;
    private final Integer amount;

    public PointsTransactionResponse(LocalDateTime createdAt, String eventTitle, Integer amount) {
        this.createdAt = createdAt;
        this.eventTitle = eventTitle;
        this.amount = amount;
    }
}
