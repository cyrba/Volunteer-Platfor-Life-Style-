package ru.volunteer.vkbot.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientResponseException;
import ru.volunteer.vkbot.DTO.BotEventParticipantResponse;
import ru.volunteer.vkbot.DTO.BotEventResponse;
import ru.volunteer.vkbot.DTO.VkCallbackRequest;
import ru.volunteer.vkbot.DTO.VkMessage;
import ru.volunteer.vkbot.DTO.VkMessageObject;
import ru.volunteer.vkbot.keyboard.VkKeyboardFactory;
import ru.volunteer.vkbot.session.EventConfirmationSession;
import ru.volunteer.vkbot.session.EventConfirmationSessionStorage;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class VkCallbackService {

    private static final Logger log =
            LoggerFactory.getLogger(VkCallbackService.class);

    private static final long MAX_USER_PEER_ID = 2_000_000_000L;

    private static final String WELCOME = "Привет! Выберите действие:";
    private static final String HELP = """
            Помощь

            • «Мои мероприятия» — список мероприятий, которыми вы управляете.
            • «Помощь» — эта справка.
            """;
    private static final String EVENTS_PROMPT =
            "Выберите мероприятие для проверки посещаемости:";
    private static final String NO_EVENTS =
            "Нет мероприятий, ожидающих подтверждения.";
    private static final String NO_PARTICIPANTS =
            "У мероприятия нет записанных участников.";
    private static final String ADMIN_ONLY =
            "Этот раздел доступен только организатору.";
    private static final String SESSION_NOT_FOUND =
            "Сессия подтверждения не найдена. Откройте список мероприятий заново.";
    private static final String INVALID_DATA =
            "Некорректные данные действия. Попробуйте ещё раз.";
    private static final String BACKEND_ERROR =
            "Не удалось получить данные от backend. Попробуйте позже.";

    private final VkApiService vkApiService;
    private final VkKeyboardFactory keyboardFactory;
    private final CallbackPayloadCodec payloadCodec;
    private final ObjectMapper objectMapper;
    private final ProfanityFilter profanityFilter;
    private final BackendApiClient backendApiClient;
    private final EventConfirmationSessionStorage sessionStorage;

    @Value("${vk.secret}")
    private String vkSecret;

    @Value("${vk.confirmation-code}")
    private String vkConfirmationCode;

    @Value("${vk.group-id}")
    private Long groupId;

    @Value("${vk.admin-id}")
    private Long adminId;

    public VkCallbackService(
            VkApiService vkApiService,
            VkKeyboardFactory keyboardFactory,
            CallbackPayloadCodec payloadCodec,
            ObjectMapper objectMapper,
            ProfanityFilter profanityFilter,
            BackendApiClient backendApiClient,
            EventConfirmationSessionStorage sessionStorage
    ) {
        this.vkApiService = vkApiService;
        this.keyboardFactory = keyboardFactory;
        this.payloadCodec = payloadCodec;
        this.objectMapper = objectMapper;
        this.profanityFilter = profanityFilter;
        this.backendApiClient = backendApiClient;
        this.sessionStorage = sessionStorage;
    }

    public boolean checkGroupId(Long groupId) {
        return groupId != null && this.groupId != null
                && this.groupId.equals(groupId);
    }

    public boolean checkSecret(String secret) {
        return vkSecret != null && vkSecret.equals(secret);
    }

    public String processEvent(VkCallbackRequest request) {
        String type = request.getType();

        if (type == null) {
            return "ok";
        }

        return switch (type) {
            case "message_new" -> {
                safely("message_new", () -> handleMessage(request));
                yield "ok";
            }
            case "message_event" -> {
                safely("message_event", () -> handleMessageEvent(request));
                yield "ok";
            }
            case "confirmation" -> vkConfirmationCode;
            default -> {
                log.info("Неизвестное событие: {}", type);
                yield "ok";
            }
        };
    }

    private void handleMessage(VkCallbackRequest request) {
        VkMessageObject object = request.getObject();

        if (object == null || object.getMessage() == null) {
            return;
        }

        VkMessage message = object.getMessage();

        if (message.getAction() != null) {
            log.info("Действие в беседе: {} member_id={}",
                    message.getAction().getType(),
                    message.getAction().getMember_id());

            if ("chat_invite_user".equals(message.getAction().getType())
                    && adminId != null
                    && adminId.equals(message.getAction().getMember_id())) {
                log.info("В беседу вступил организатор {}", adminId);
            }
            return;
        }

        Long peerId = message.getPeerId();

        if (isPersonalDialog(peerId)) {
            log.info("message_new от user_id={} peer_id={}",
                    message.getFromId(), peerId);
            vkApiService.sendMessage(peerId, WELCOME, keyboardFactory.mainMenu());
            return;
        }

        if (handleAdminCommand(message, peerId)) {
            return;
        }

        if (peerId != null
                && peerId >= MAX_USER_PEER_ID
                && message.getConversationMessageId() != null
                && profanityFilter.containsProfanity(message.getText())) {

            try {
                vkApiService.deleteMessage(
                        peerId,
                        message.getConversationMessageId()
                );
                sendModerationMessage(
                        peerId,
                        "Сообщение удалено: нецензурная лексика."
                );
            } catch (Exception exception) {
                log.error(
                        "Не удалось удалить сообщение peerId={}, cmid={}",
                        peerId,
                        message.getConversationMessageId(),
                        exception
                );
                sendModerationMessage(
                        peerId,
                        "Не удалось удалить сообщение с нецензурной лексикой."
                );
            }

            log.info("Модерация сообщения: peerId={}, fromId={}",
                    peerId, message.getFromId());
            return;
        }

        log.info("Сообщение из беседы: peer_id={} from_id={}",
                peerId, message.getFromId());
    }

    private boolean handleAdminCommand(VkMessage message, Long peerId) {
        String text = message.getText() == null
                ? ""
                : message.getText().trim();

        if (!text.equalsIgnoreCase("!delete")
                && !text.equalsIgnoreCase("!kick")) {
            return false;
        }

        if (peerId == null || peerId < MAX_USER_PEER_ID) {
            return true;
        }

        if (adminId == null || !adminId.equals(message.getFromId())) {
            sendModerationMessage(
                    peerId,
                    "Команда доступна только администратору."
            );
            return true;
        }

        if (text.equalsIgnoreCase("!delete")) {
            handleDeleteCommand(message, peerId);
        } else {
            handleKickCommand(message, peerId);
        }

        return true;
    }

    private void handleDeleteCommand(VkMessage message, Long peerId) {
        VkMessage replied = message.getReplyMessage();

        if (replied == null || replied.getConversationMessageId() == null) {
            sendModerationMessage(
                    peerId,
                    "Ответьте на сообщение командой !delete."
            );
            return;
        }

        if (!isReplyFromCurrentChat(replied, peerId)) {
            sendModerationMessage(
                    peerId,
                    "Можно удалить только сообщение из этой беседы."
            );
            return;
        }

        try {
            vkApiService.deleteMessage(
                    peerId,
                    replied.getConversationMessageId()
            );
            deleteCommandMessage(message, peerId);
            sendModerationMessage(peerId, "Сообщение удалено.");
        } catch (Exception exception) {
            log.error("Не удалось удалить сообщение командой !delete", exception);
            sendModerationMessage(peerId, "Не удалось удалить сообщение.");
        }
    }

    private void handleKickCommand(VkMessage message, Long peerId) {
        VkMessage replied = message.getReplyMessage();

        if (replied == null || replied.getFromId() == null) {
            sendModerationMessage(
                    peerId,
                    "Ответьте на сообщение пользователя командой !kick."
            );
            return;
        }

        if (!isReplyFromCurrentChat(replied, peerId)) {
            sendModerationMessage(
                    peerId,
                    "Можно исключить только участника из этой беседы."
            );
            return;
        }

        Long targetUserId = replied.getFromId();

        if (targetUserId <= 0) {
            sendModerationMessage(
                    peerId,
                    "Нельзя исключить сообщество или бота."
            );
            return;
        }

        if (adminId != null && adminId.equals(targetUserId)) {
            sendModerationMessage(
                    peerId,
                    "Нельзя исключить администратора."
            );
            return;
        }

        try {
            vkApiService.removeChatUser(peerId, targetUserId);
            deleteCommandMessage(message, peerId);
            sendModerationMessage(peerId, "Участник исключён из беседы.");
        } catch (Exception exception) {
            log.error(
                    "Не удалось исключить пользователя {} из беседы {}",
                    targetUserId,
                    peerId,
                    exception
            );
            sendModerationMessage(
                    peerId,
                    "Не удалось исключить участника."
            );
        }
    }

    private boolean isReplyFromCurrentChat(VkMessage replied, Long peerId) {
        return replied.getPeerId() == null
                || peerId.equals(replied.getPeerId());
    }

    private void deleteCommandMessage(VkMessage message, Long peerId) {
        if (message.getConversationMessageId() == null) {
            return;
        }

        try {
            vkApiService.deleteMessage(
                    peerId,
                    message.getConversationMessageId()
            );
        } catch (Exception exception) {
            log.error("Не удалось удалить сообщение с командой", exception);
        }
    }

    private void handleMessageEvent(VkCallbackRequest request) {
        VkMessageObject object = request.getObject();

        if (object == null) {
            return;
        }

        Long peerId = object.getPeerId();
        Long vkUserId = object.getUserId();
        String eventId = object.getEventId();

        if (!isPersonalDialog(peerId)) {
            log.info("Пропущено message_event из peer_id={}: не личный диалог", peerId);
            return;
        }

        if (peerId == null || vkUserId == null || eventId == null) {
            log.warn("message_event без peer_id/user_id/event_id");
            return;
        }

        JsonNode payload = object.getPayload();

        Optional<BotCallbackPayload> decoded =
                payloadCodec.decodePayload(payload);

        if (decoded.isEmpty()) {
            log.warn("Неизвестный payload от user_id={}: {}", vkUserId, payload);
            answerEvent(eventId, vkUserId, peerId, "Неизвестная команда");
            return;
        }

        BotCallbackPayload callback = decoded.get();
        BotAction action = callback.action();

        if (requiresAdmin(action) && !isAdmin(vkUserId)) {
            answerEvent(eventId, vkUserId, peerId, ADMIN_ONLY);
            showScreen(peerId, object.getConversationMessageId(), ADMIN_ONLY);
            return;
        }

        switch (action) {
            case HELP -> {
                answerEvent(eventId, vkUserId, peerId, "Помощь");
                showScreen(peerId, object.getConversationMessageId(), HELP);
            }
            case EVENTS -> {
                answerEvent(eventId, vkUserId, peerId, "Мои мероприятия");
                sessionStorage.remove(vkUserId);
                showEvents(peerId, object.getConversationMessageId(), 0);
            }
            case EVENTS_PAGE -> {
                answerEvent(eventId, vkUserId, peerId, "Страница мероприятий");

                Integer page = callback.page();

                if (page == null || page < 0) {
                    showScreen(
                            peerId,
                            object.getConversationMessageId(),
                            INVALID_DATA,
                            keyboardFactory.mainMenu()
                    );
                    return;
                }

                showEvents(peerId, object.getConversationMessageId(), page);
            }
            case SELECT_EVENT -> handleSelectEvent(
                    vkUserId,
                    peerId,
                    object.getConversationMessageId(),
                    callback
            );
            case TOGGLE_PARTICIPANT -> handleToggleParticipant(
                    vkUserId,
                    peerId,
                    object.getConversationMessageId(),
                    eventId,
                    callback
            );
            case PARTICIPANTS_PAGE -> handleParticipantsPage(
                    vkUserId,
                    peerId,
                    object.getConversationMessageId(),
                    eventId,
                    callback
            );
            case AWARD_POINTS -> handleAwardPoints(
                    vkUserId,
                    peerId,
                    object.getConversationMessageId(),
                    eventId,
                    callback
            );
            case CANCEL -> {
                answerEvent(eventId, vkUserId, peerId, "Действие отменено");
                sessionStorage.remove(vkUserId);
                showEvents(peerId, object.getConversationMessageId(), 0);
            }
        }
    }

    private void handleSelectEvent(
            Long vkUserId,
            Long peerId,
            Long conversationMessageId,
            BotCallbackPayload callback
    ) {
        Long eventId = callback.eventId();

        if (!isValidId(eventId)) {
            showScreen(
                    peerId,
                    conversationMessageId,
                    INVALID_DATA,
                    keyboardFactory.mainMenu()
            );
            return;
        }

        try {
            List<BotEventParticipantResponse> participants =
                    backendApiClient.getEventParticipants(eventId);

            EventConfirmationSession session =
                    new EventConfirmationSession(
                            eventId,
                            peerId,
                            conversationMessageId,
                            participants
                    );

            sessionStorage.save(vkUserId, session);
            showParticipants(peerId, conversationMessageId, session);
        } catch (RestClientResponseException exception) {
            log.error("Backend отклонил загрузку участников eventId={}", eventId, exception);
            showScreen(
                    peerId,
                    conversationMessageId,
                    exception.getStatusCode().value() == 409
                            ? "Мероприятие недоступно для подтверждения."
                            : BACKEND_ERROR,
                    keyboardFactory.mainMenu()
            );
        } catch (Exception exception) {
            log.error("Не удалось загрузить участников eventId={}", eventId, exception);
            showScreen(
                    peerId,
                    conversationMessageId,
                    BACKEND_ERROR,
                    keyboardFactory.mainMenu()
            );
        }
    }

    private void handleToggleParticipant(
            Long vkUserId,
            Long peerId,
            Long conversationMessageId,
            String eventId,
            BotCallbackPayload callback
    ) {
        EventConfirmationSession session = sessionStorage.get(vkUserId);

        if (session == null) {
            showScreen(
                    peerId,
                    conversationMessageId,
                    SESSION_NOT_FOUND,
                    keyboardFactory.mainMenu()
            );
            return;
        }

        Long participantUserId = callback.userId();
        Integer page = callback.page();

        if (!session.getEventId().equals(callback.eventId())
                || !isValidId(participantUserId)
                || page == null || page < 0) {
            showScreen(
                    peerId,
                    conversationMessageId,
                    INVALID_DATA,
                    keyboardFactory.participantsKeyboard(session)
            );
            return;
        }

        boolean participantExists = session.getParticipants().stream()
                .anyMatch(participant ->
                        participantUserId.equals(participant.userId()));

        if (!participantExists) {
            showScreen(
                    peerId,
                    conversationMessageId,
                    INVALID_DATA,
                    keyboardFactory.participantsKeyboard(session)
            );
            return;
        }

        if (!session.getAttendedUserIds().remove(participantUserId)) {
            session.getAttendedUserIds().add(participantUserId);
        }

        int totalPages = VkKeyboardFactory.totalPages(
                session.getParticipants().size(),
                VkKeyboardFactory.PARTICIPANTS_PAGE_SIZE
        );
        session.setCurrentPage(
                VkKeyboardFactory.clampPage(page, totalPages)
        );

        answerEvent(eventId, vkUserId, peerId, "Отметка обновлена");
        showParticipants(peerId, conversationMessageId, session);
    }

    private void handleParticipantsPage(
            Long vkUserId,
            Long peerId,
            Long conversationMessageId,
            String eventId,
            BotCallbackPayload callback
    ) {
        EventConfirmationSession session = sessionStorage.get(vkUserId);

        if (session == null) {
            showScreen(
                    peerId,
                    conversationMessageId,
                    SESSION_NOT_FOUND,
                    keyboardFactory.mainMenu()
            );
            return;
        }

        Integer page = callback.page();

        if (!session.getEventId().equals(callback.eventId())
                || page == null || page < 0) {
            showScreen(
                    peerId,
                    conversationMessageId,
                    INVALID_DATA,
                    keyboardFactory.participantsKeyboard(session)
            );
            return;
        }

        int totalPages = VkKeyboardFactory.totalPages(
                session.getParticipants().size(),
                VkKeyboardFactory.PARTICIPANTS_PAGE_SIZE
        );
        session.setCurrentPage(
                VkKeyboardFactory.clampPage(page, totalPages)
        );

        answerEvent(eventId, vkUserId, peerId, "Страница участников");
        showParticipants(peerId, conversationMessageId, session);
    }

    private void handleAwardPoints(
            Long vkUserId,
            Long peerId,
            Long conversationMessageId,
            String eventId,
            BotCallbackPayload callback
    ) {
        EventConfirmationSession session = sessionStorage.get(vkUserId);

        if (session == null) {
            showScreen(
                    peerId,
                    conversationMessageId,
                    SESSION_NOT_FOUND,
                    keyboardFactory.mainMenu()
            );
            return;
        }

        if (!session.getEventId().equals(callback.eventId())) {
            showScreen(
                    peerId,
                    conversationMessageId,
                    INVALID_DATA,
                    keyboardFactory.participantsKeyboard(session)
            );
            return;
        }

        try {
            backendApiClient.awardEventPoints(
                    session.getEventId(),
                    new ArrayList<>(session.getAttendedUserIds())
            );

            sessionStorage.remove(vkUserId);

            answerEvent(eventId, vkUserId, peerId, "Баллы начислены");
            showScreen(
                    peerId,
                    conversationMessageId,
                    "Баллы успешно начислены.",
                    keyboardFactory.mainMenu()
            );
        } catch (RestClientResponseException exception) {
            log.error(
                    "Backend отклонил начисление eventId={}",
                    session.getEventId(),
                    exception
            );

            if (exception.getStatusCode().value() == 409) {
                sessionStorage.remove(vkUserId);
                answerEvent(eventId, vkUserId, peerId, "Начисление отклонено");
                showScreen(
                        peerId,
                        conversationMessageId,
                        "Баллы уже начислены или мероприятие недоступно.",
                        keyboardFactory.mainMenu()
                );
                return;
            }

            answerEvent(eventId, vkUserId, peerId, "Ошибка начисления");
            showScreen(
                    peerId,
                    conversationMessageId,
                    BACKEND_ERROR,
                    keyboardFactory.participantsKeyboard(session)
            );
        } catch (Exception exception) {
            log.error(
                    "Не удалось начислить баллы eventId={}",
                    session.getEventId(),
                    exception
            );
            answerEvent(eventId, vkUserId, peerId, "Ошибка начисления");
            showScreen(
                    peerId,
                    conversationMessageId,
                    BACKEND_ERROR,
                    keyboardFactory.participantsKeyboard(session)
            );
        }
    }

    private void showEvents(
            Long peerId,
            Long conversationMessageId,
            int page
    ) {
        try {
            List<BotEventResponse> events =
                    backendApiClient.getEventsAwaitingPoints();

            if (events.isEmpty()) {
                showScreen(
                        peerId,
                        conversationMessageId,
                        NO_EVENTS,
                        keyboardFactory.mainMenu()
                );
                return;
            }

            int totalPages = VkKeyboardFactory.totalPages(
                    events.size(),
                    VkKeyboardFactory.EVENTS_PAGE_SIZE
            );
            int currentPage = VkKeyboardFactory.clampPage(page, totalPages);

            showScreen(
                    peerId,
                    conversationMessageId,
                    EVENTS_PROMPT,
                    keyboardFactory.eventsKeyboard(events, currentPage)
            );
        } catch (Exception exception) {
            log.error("Не удалось загрузить мероприятия", exception);
            showScreen(
                    peerId,
                    conversationMessageId,
                    BACKEND_ERROR,
                    keyboardFactory.mainMenu()
            );
        }
    }

    private void showParticipants(
            Long peerId,
            Long conversationMessageId,
            EventConfirmationSession session
    ) {
        String text = session.getParticipants().isEmpty()
                ? NO_PARTICIPANTS
                : "Отметьте присутствовавших участников. Отмечено: "
                        + session.getAttendedUserIds().size()
                        + " из " + session.getParticipants().size() + ".";

        showScreen(
                peerId,
                conversationMessageId,
                text,
                keyboardFactory.participantsKeyboard(session)
        );
    }

    private boolean requiresAdmin(BotAction action) {
        return action != BotAction.HELP;
    }

    private boolean isAdmin(Long userId) {
        return adminId != null && adminId.equals(userId);
    }

    private boolean isValidId(Long id) {
        return id != null && id > 0;
    }

    private void showScreen(
            Long peerId,
            Long conversationMessageId,
            String text
    ) {
        showScreen(
                peerId,
                conversationMessageId,
                text,
                keyboardFactory.mainMenu()
        );
    }

    private void showScreen(
            Long peerId,
            Long conversationMessageId,
            String text,
            String keyboard
    ) {
        if (conversationMessageId != null) {
            try {
                vkApiService.editMessage(
                        peerId,
                        conversationMessageId,
                        text,
                        keyboard
                );
                return;
            } catch (Exception exception) {
                log.warn(
                        "Не удалось отредактировать сообщение cmid={}, отправляю новое: {}",
                        conversationMessageId,
                        exception.getMessage()
                );
            }
        }

        try {
            vkApiService.sendMessage(peerId, text, keyboard);
        } catch (Exception exception) {
            log.error("Не удалось отправить сообщение peer_id={}", peerId, exception);
        }
    }

    private void sendModerationMessage(Long peerId, String text) {
        try {
            vkApiService.sendMessage(peerId, text);
        } catch (Exception exception) {
            log.error("Не удалось отправить сообщение модерации peer_id={}",
                    peerId, exception);
        }
    }

    private void answerEvent(
            String eventId,
            Long userId,
            Long peerId,
            String text
    ) {
        try {
            String eventData = objectMapper.writeValueAsString(Map.of(
                    "type", "show_snackbar",
                    "text", text
            ));
            vkApiService.sendMessageEventAnswer(
                    eventId, userId, peerId, eventData
            );
        } catch (Exception exception) {
            log.error("Не удалось ответить на message_event {}", eventId, exception);
        }
    }

    private boolean isPersonalDialog(Long peerId) {
        return peerId != null && peerId > 0 && peerId < MAX_USER_PEER_ID;
    }

    private void safely(String eventType, Runnable action) {
        try {
            action.run();
        } catch (Exception exception) {
            log.error("Ошибка обработки события {}", eventType, exception);
        }
    }
}
