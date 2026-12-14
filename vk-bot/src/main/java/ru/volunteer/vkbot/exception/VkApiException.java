package ru.volunteer.vkbot.exception;

public class VkApiException extends RuntimeException {

    private final int errorCode;

    public VkApiException(String message) {
        super(message);
        this.errorCode = -1;
    }

    public VkApiException(int errorCode, String message) {
        super("VK API error " + errorCode + ": " + message);
        this.errorCode = errorCode;
    }

    public int getErrorCode() {
        return errorCode;
    }
}
