
package ru.volunteer.vkbot.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import ru.volunteer.vkbot.DTO.BotEventResponse;
import ru.volunteer.vkbot.DTO.VkCallbackRequest;
import ru.volunteer.vkbot.DTO.VkMessage;
import ru.volunteer.vkbot.DTO.VkMessageObject;
import ru.volunteer.vkbot.keyboard.VkKeyboardFactory;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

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

    private final VkApiService vkApiService;
    private final VkKeyboardFactory keyboardFactory;
    private final CallbackPayloadCodec payloadCodec;
    private final ObjectMapper objectMapper;
    private final ProfanityFilter profanityFilter;
    private final BackendApiClient backendApiClient;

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
            BackendApiClient backendApiClient
    ) {
        this.vkApiService = vkApiService;
        this.keyboardFactory = keyboardFactory;
        this.payloadCodec = payloadCodec;
        this.objectMapper = objectMapper;
        this.profanityFilter = profanityFilter;
        this.backendApiClient = backendApiClient;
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

        if (peerId != null
                && peerId >= MAX_USER_PEER_ID
                && message.getConversationMessageId() != null
                && profanityFilter.containsProfanity(message.getText())) {

            vkApiService.deleteMessage(
                    peerId,
                    message.getConversationMessageId()
            );
            vkApiService.sendMessage(peerId, "АЛО НЕ РУГАЙСЯ ЛОЛ ТИПО");

            log.info("Удалено сообщение с бранью: peerId={}, fromId={}",
                    peerId, message.getFromId());
            return;
        }

        log.info("Сообщение из беседы: peer_id={} from_id={}",
                peerId, message.getFromId());
    }

    private void handleMessageEvent(VkCallbackRequest request) {
        VkMessageObject object = request.getObject();

        if (object == null) {
            return;
        }

        Long peerId = object.getPeerId();
        Long userId = object.getUserId();
        String eventId = object.getEventId();

        if (!isPersonalDialog(peerId)) {
            log.info("Пропущено message_event из peer_id={}: не личный диалог", peerId);
            return;
        }

        if (peerId == null || userId == null || eventId == null) {
            log.warn("message_event без peer_id/user_id/event_id");
            return;
        }

        JsonNode payload = object.getPayload();

        Optional<BotCallbackPayload> decoded =
                payloadCodec.decodePayload(payload);

        if (decoded.isEmpty()) {
            log.warn("Неизвестный payload от user_id={}: {}", userId, payload);
            answerEvent(eventId, userId, peerId, "Неизвестная команда");
            return;
        }

        BotCallbackPayload callback = decoded.get();

        switch (callback.action()) {
            case HELP -> {
                answerEvent(eventId, userId, peerId, "Помощь");
                showScreen(peerId, object.getConversationMessageId(), HELP);
            }
            case EVENTS -> {
                answerEvent(eventId, userId, peerId, "Мои мероприятия");

                if (adminId == null || !adminId.equals(userId)) {
                    showScreen(
                            peerId,
                            object.getConversationMessageId(),
                            "Этот раздел доступен только организатору."
                    );
                    return;
                }

                List<BotEventResponse> events =
                        backendApiClient.getEventsAwaitingPoints();

                if (events.isEmpty()) {
                    showScreen(
                            peerId,
                            object.getConversationMessageId(),
                            "Нет мероприятий, ожидающих подтверждения."
                    );
                    return;
                }

                showScreen(
                        peerId,
                        object.getConversationMessageId(),
                        "Выберите мероприятие для проверки посещаемости:",
                        keyboardFactory.eventsKeyboard(events)
                );
            }
            default -> {
                answerEvent(
                        eventId,
                        userId,
                        peerId,
                        "Эта команда пока не поддерживается."
                );
            }
        }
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
