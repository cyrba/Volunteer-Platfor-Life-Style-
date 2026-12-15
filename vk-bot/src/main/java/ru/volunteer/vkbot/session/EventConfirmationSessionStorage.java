package ru.volunteer.vkbot.session;

import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class EventConfirmationSessionStorage {

    private final Map<Long, EventConfirmationSession> sessions =
            new ConcurrentHashMap<>();

    public void save(Long adminId, EventConfirmationSession session) {
        sessions.put(adminId, session);
    }

    public EventConfirmationSession get(Long adminId) {
        return sessions.get(adminId);
    }

    public void remove(Long adminId) {
        sessions.remove(adminId);
    }
}