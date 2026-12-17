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

    public static final int EVENTS_PAGE_SIZE = 5;
    public static final int PARTICIPANTS_PAGE_SIZE = 4;

    private static final int MAX_LABEL_LENGTH = 40;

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

    public String eventsKeyboard(List<BotEventResponse> events, int page) {
        if (events == null || events.isEmpty()) {
            return mainMenu();
        }

        int totalPages = totalPages(events.size(), EVENTS_PAGE_SIZE);
        int currentPage = clamp(page, totalPages);
        int start = currentPage * EVENTS_PAGE_SIZE;
        int end = Math.min(start + EVENTS_PAGE_SIZE, events.size());

        List<List<VkKeyboard.Button>> buttons = new ArrayList<>();

        for (int i = start; i < end; i++) {
            BotEventResponse event = events.get(i);
            String title = event.title() != null && !event.title().isBlank()
                    ? event.title()
                    : "Мероприятие #" + event.id();

            buttons.add(List.of(VkKeyboard.callback(
                    truncate(title),
                    payload(Map.of(
                            "a", "select_event",
                            "eventId", event.id()
                    )),
                    "primary"
            )));
        }

        List<VkKeyboard.Button> navigation = new ArrayList<>();

        if (currentPage > 0) {
            navigation.add(VkKeyboard.callback(
                    "Назад",
                    payload(Map.of(
                            "a", "events_page",
                            "page", currentPage - 1
                    )),
                    "secondary"
            ));
        }

        if (currentPage < totalPages - 1) {
            navigation.add(VkKeyboard.callback(
                    "Вперёд",
                    payload(Map.of(
                            "a", "events_page",
                            "page", currentPage + 1
                    )),
                    "secondary"
            ));
        }

        navigation.add(VkKeyboard.callback(
                "В главное меню",
                payload(Map.of("a", "cancel")),
                "secondary"
        ));

        buttons.add(navigation);

        return toJson(new VkKeyboard(true, buttons));
    }

    public String participantsKeyboard(EventConfirmationSession session) {
        List<BotEventParticipantResponse> participants = session.getParticipants();

        int totalPages = totalPages(
                participants.size(),
                PARTICIPANTS_PAGE_SIZE
        );
        int currentPage = clamp(session.getCurrentPage(), totalPages);
        int start = currentPage * PARTICIPANTS_PAGE_SIZE;
        int end = Math.min(start + PARTICIPANTS_PAGE_SIZE, participants.size());

        List<List<VkKeyboard.Button>> buttons = new ArrayList<>();

        for (int i = start; i < end; i++) {
            BotEventParticipantResponse participant = participants.get(i);
            boolean attended = session.getAttendedUserIds()
                    .contains(participant.userId());

            String label = (attended ? "✅ " : "⬜ ")
                    + participantLabel(participant);

            buttons.add(List.of(VkKeyboard.callback(
                    truncate(label),
                    payload(Map.of(
                            "a", "toggle_participant",
                            "eventId", session.getEventId(),
                            "userId", participant.userId(),
                            "page", currentPage
                    )),
                    attended ? "positive" : "secondary"
            )));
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
                        "Вперёд",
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
                        "Завершить",
                        payload(Map.of(
                                "a", "award_points",
                                "eventId", session.getEventId()
                        )),
                        "positive"
                ),
                VkKeyboard.callback(
                        "Отмена",
                        payload(Map.of("a", "cancel")),
                        "secondary"
                )
        ));

        return toJson(new VkKeyboard(true, buttons));
    }

    public static int totalPages(int itemCount, int pageSize) {
        return Math.max(1, (itemCount + pageSize - 1) / pageSize);
    }

    public static int clampPage(int page, int totalPages) {
        return Math.max(0, Math.min(page, totalPages - 1));
    }

    private int clamp(int page, int totalPages) {
        return clampPage(page, totalPages);
    }

    private String participantLabel(BotEventParticipantResponse participant) {
        String name = participant.name() != null
                ? participant.name().trim()
                : "";
        String surname = participant.surname() != null
                ? participant.surname().trim()
                : "";

        String label = (name + " " + surname).trim();

        return label.isEmpty()
                ? "Участник #" + participant.userId()
                : label;
    }

    private String truncate(String value) {
        if (value == null || value.length() <= MAX_LABEL_LENGTH) {
            return value;
        }

        return value.substring(0, MAX_LABEL_LENGTH - 1) + "…";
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
}
