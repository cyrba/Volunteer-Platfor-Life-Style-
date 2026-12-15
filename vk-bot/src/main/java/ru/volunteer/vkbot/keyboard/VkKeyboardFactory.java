package ru.volunteer.vkbot.keyboard;

import org.springframework.stereotype.Component;
import ru.volunteer.vkbot.DTO.BotEventParticipantResponse;
import ru.volunteer.vkbot.DTO.BotEventResponse;
import ru.volunteer.vkbot.session.EventConfirmationSession;
import tools.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Component
public class VkKeyboardFactory {

    private final ObjectMapper objectMapper;

    public VkKeyboardFactory(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public String mainMenu() {
        VkKeyboard keyboard = new VkKeyboard(true, List.of(
                List.of(VkKeyboard.callback(
                        "Мои мероприятия",
                        payload(Map.of("a", "events")),
                        "primary"
                )),
                List.of(VkKeyboard.callback(
                        "Помощь",
                        payload(Map.of("a", "help")),
                        "secondary"
                ))
        ));

        return toJson(keyboard);
    }

    private String payload(Object value) {
        return toJson(value);
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (Exception exception) {
            throw new IllegalStateException("Не удалось собрать JSON клавиатуры", exception);
        }
    }
    public String eventsKeyboard(List<BotEventResponse> events) {
        List<List<VkKeyboard.Button>> buttons = new ArrayList<>();

        for (BotEventResponse event : events) {
            buttons.add(List.of(
                    VkKeyboard.callback(
                            event.title(),
                            payload(Map.of(
                                    "a", "select_event",
                                    "eventId", event.id()
                            )),
                            "primary"
                    )
            ));
        }

        buttons.add(List.of(
                VkKeyboard.callback(
                        "Назад",
                        payload(Map.of("a", "cancel")),
                        "secondary"
                )
        ));

        return toJson(new VkKeyboard(true, buttons));
    }
    public String participantsKeyboard(
            EventConfirmationSession session,
            int page
    ) {
        final int pageSize = 6;
        List<BotEventParticipantResponse> participants = session.getParticipants();

        int totalPages = Math.max(1, (int) Math.ceil(
                (double) participants.size() / pageSize
        ));

        int currentPage = Math.max(0, Math.min(page, totalPages - 1));
        int start = currentPage * pageSize;
        int end = Math.min(start + pageSize, participants.size());

        List<List<VkKeyboard.Button>> buttons = new ArrayList<>();

        for (int i = start; i < end; i++) {
            BotEventParticipantResponse participant = participants.get(i);
            boolean attended = session.getAttendedUserIds()
                    .contains(participant.userId());

            String label = (attended ? "✅ " : "⬜ ")
                    + participant.name() + " " + participant.surname();

            buttons.add(List.of(
                    VkKeyboard.callback(
                            label,
                            payload(Map.of(
                                    "a", "toggle_participant",
                                    "eventId", session.getEventId(),
                                    "userId", participant.userId(),
                                    "page", currentPage
                            )),
                            attended ? "positive" : "secondary"
                    )
            ));
        }

        if (totalPages > 1) {
            List<VkKeyboard.Button> navigation = new ArrayList<>();

            if (currentPage > 0) {
                navigation.add(VkKeyboard.callback(
                        "Назад",
                        payload(Map.of(
                                "a", "participants_page",
                                "eventId", session.getEventId(),
                                "page", currentPage - 1
                        )),
                        "secondary"
                ));
            }

            if (currentPage < totalPages - 1) {
                navigation.add(VkKeyboard.callback(
                        "Далее",
                        payload(Map.of(
                                "a", "participants_page",
                                "eventId", session.getEventId(),
                                "page", currentPage + 1
                        )),
                        "secondary"
                ));
            }

            buttons.add(navigation);
        }

        buttons.add(List.of(
                VkKeyboard.callback(
                        "Завершить мероприятие",
                        payload(Map.of(
                                "a", "award_points",
                                "eventId", session.getEventId()
                        )),
                        "positive"
                )
        ));

        buttons.add(List.of(
                VkKeyboard.callback(
                        "Отмена",
                        payload(Map.of("a", "cancel")),
                        "secondary"
                )
        ));

        return toJson(new VkKeyboard(true, buttons));
    }
}
