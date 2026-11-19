package com.tpu.volunteer.DTO;

public class ResponseAlarm {

    private String message;

    public ResponseAlarm(String message) {
        this.message = message;
    }

    public String getMessage() {
        return message;
    }
}