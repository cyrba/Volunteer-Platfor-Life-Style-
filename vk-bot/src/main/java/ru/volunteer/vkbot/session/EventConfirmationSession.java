package ru.volunteer.vkbot.session;

import ru.volunteer.vkbot.DTO.BotEventParticipantResponse;

import java.util.List;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

public class EventConfirmationSession {

    private final Long eventId;
    private final Long peerId;
    private final Long conversationMessageId;
    private final List<BotEventParticipantResponse> participants;
    private final Set<Long> attendedUserIds = ConcurrentHashMap.newKeySet();
    private volatile int currentPage;

    public EventConfirmationSession(
            Long eventId,
            Long peerId,
            Long conversationMessageId,
            List<BotEventParticipantResponse> participants
    ) {
        this.eventId = eventId;
        this.peerId = peerId;
        this.conversationMessageId = conversationMessageId;
        this.participants = participants;

        for (BotEventParticipantResponse participant : participants) {
            if (participant.attended()) {
                attendedUserIds.add(participant.userId());
            }
        }
    }

    public Long getEventId() {
        return eventId;
    }

    public Long getPeerId() {
        return peerId;
    }

    public Long getConversationMessageId() {
        return conversationMessageId;
    }

    public List<BotEventParticipantResponse> getParticipants() {
        return participants;
    }

    public Set<Long> getAttendedUserIds() {
        return attendedUserIds;
    }

    public int getCurrentPage() {
        return currentPage;
    }

    public void setCurrentPage(int currentPage) {
        this.currentPage = currentPage;
    }
}