package ru.volunteer.vkbot.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import ru.volunteer.vkbot.DTO.BotEventParticipantResponse;
import ru.volunteer.vkbot.DTO.BotEventResponse;
import ru.volunteer.vkbot.DTO.VkCallbackRequest;
import ru.volunteer.vkbot.DTO.VkMessage;
import ru.volunteer.vkbot.DTO.VkMessageObject;
import ru.volunteer.vkbot.keyboard.VkKeyboardFactory;
import ru.volunteer.vkbot.session.EventConfirmationSession;
import ru.volunteer.vkbot.session.EventConfirmationSessionStorage;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class VkCallbackServiceTest {

    private final ObjectMapper objectMapper = JsonMapper.builder().build();

    private VkApiService vkApiService;
    private VkKeyboardFactory keyboardFactory;
    private BackendApiClient backendApiClient;
    private EventConfirmationSessionStorage sessionStorage;
    private ProfanityFilter profanityFilter;
    private VkCallbackService callbackService;

    @BeforeEach
    void setUp() {
        vkApiService = mock(VkApiService.class);
        keyboardFactory = mock(VkKeyboardFactory.class);
        backendApiClient = mock(BackendApiClient.class);
        sessionStorage = new EventConfirmationSessionStorage();

        CallbackPayloadCodec payloadCodec =
                new CallbackPayloadCodec(objectMapper);
        profanityFilter = mock(ProfanityFilter.class);

        callbackService = new VkCallbackService(
                vkApiService,
                keyboardFactory,
                payloadCodec,
                objectMapper,
                profanityFilter,
                backendApiClient,
                sessionStorage
        );

        ReflectionTestUtils.setField(callbackService, "adminId", 1L);

        when(keyboardFactory.mainMenu()).thenReturn("main");
        when(keyboardFactory.eventsKeyboard(anyList(), anyInt()))
                .thenReturn("events-kb");
        when(keyboardFactory.participantsKeyboard(any()))
                .thenReturn("participants-kb");
    }

    @Test
    void ignoresEventsFromGroupChat() {
        VkCallbackRequest request = eventRequest(
                2_000_000_001L,
                1L,
                "{\"a\":\"events\"}",
                10L
        );

        assertEquals("ok", callbackService.processEvent(request));

        verifyNoInteractions(vkApiService, keyboardFactory, backendApiClient);
    }

    @Test
    void nonAdminCannotOpenEvents() {
        callbackService.processEvent(eventRequest(
                2L,
                "{\"a\":\"events\"}",
                10L
        ));

        verify(backendApiClient, never()).getEventsAwaitingPoints();
        verify(vkApiService).editMessage(
                eq(1L),
                eq(10L),
                eq("Этот раздел доступен только организатору."),
                eq("main")
        );
    }

    @Test
    void opensEventsScreen() {
        when(backendApiClient.getEventsAwaitingPoints()).thenReturn(List.of(
                new BotEventResponse(5L, "Event", LocalDateTime.now(), 123L)
        ));

        callbackService.processEvent(eventRequest(
                1L,
                "{\"a\":\"events\"}",
                10L
        ));

        verify(vkApiService).editMessage(
                1L,
                10L,
                "Выберите мероприятие для проверки посещаемости:",
                "events-kb"
        );
    }

    @Test
    void showsNoEventsMessage() {
        when(backendApiClient.getEventsAwaitingPoints()).thenReturn(List.of());

        callbackService.processEvent(eventRequest(
                1L,
                "{\"a\":\"events\"}",
                10L
        ));

        verify(vkApiService).editMessage(
                1L,
                10L,
                "Нет мероприятий, ожидающих подтверждения.",
                "main"
        );
    }

    @Test
    void selectEventCreatesSession() {
        when(backendApiClient.getEventParticipants(5L)).thenReturn(List.of(
                new BotEventParticipantResponse(1L, "Иван", "Иванов", true),
                new BotEventParticipantResponse(2L, "Пётр", "Петров", false)
        ));

        callbackService.processEvent(eventRequest(
                1L,
                "{\"a\":\"select_event\",\"eventId\":5}",
                10L
        ));

        EventConfirmationSession session = sessionStorage.get(1L);

        assertNotNull(session);
        assertEquals(5L, session.getEventId());
        assertEquals(1, session.getAttendedUserIds().size());

        verify(vkApiService).editMessage(
                eq(1L),
                eq(10L),
                contains("Отмечено: 1 из 2"),
                eq("participants-kb")
        );
    }

    @Test
    void togglesPersistAcrossPages() {
        List<BotEventParticipantResponse> participants = new ArrayList<>();

        for (long i = 1; i <= 6; i++) {
            participants.add(new BotEventParticipantResponse(
                    i, "Имя" + i, "Фамилия" + i, false
            ));
        }

        EventConfirmationSession session = new EventConfirmationSession(
                5L, 1L, 10L, participants
        );
        sessionStorage.save(1L, session);

        callbackService.processEvent(eventRequest(
                1L,
                "{\"a\":\"toggle_participant\",\"eventId\":5,\"userId\":2,\"page\":0}",
                10L
        ));

        assertTrue(session.getAttendedUserIds().contains(2L));

        callbackService.processEvent(eventRequest(
                1L,
                "{\"a\":\"participants_page\",\"eventId\":5,\"page\":1}",
                10L
        ));

        assertEquals(1, session.getCurrentPage());

        callbackService.processEvent(eventRequest(
                1L,
                "{\"a\":\"toggle_participant\",\"eventId\":5,\"userId\":6,\"page\":1}",
                10L
        ));

        callbackService.processEvent(eventRequest(
                1L,
                "{\"a\":\"participants_page\",\"eventId\":5,\"page\":0}",
                10L
        ));

        assertEquals(0, session.getCurrentPage());
        assertTrue(session.getAttendedUserIds().containsAll(List.of(2L, 6L)));
        verifyNoInteractions(backendApiClient);
    }

    @Test
    void successfulAwardRemovesSession() {
        sessionStorage.save(1L, new EventConfirmationSession(
                5L,
                1L,
                10L,
                List.of(new BotEventParticipantResponse(
                        1L, "Иван", "Иванов", true
                ))
        ));

        callbackService.processEvent(eventRequest(
                1L,
                "{\"a\":\"award_points\",\"eventId\":5}",
                10L
        ));

        verify(backendApiClient).awardEventPoints(eq(5L), anyList());
        assertNull(sessionStorage.get(1L));
        verify(vkApiService).editMessage(
                1L, 10L, "Баллы успешно начислены.", "main"
        );
    }

    @Test
    void backendErrorKeepsSessionForRetry() {
        sessionStorage.save(1L, new EventConfirmationSession(
                5L,
                1L,
                10L,
                List.of(new BotEventParticipantResponse(
                        1L, "Иван", "Иванов", true
                ))
        ));

        doThrow(new RuntimeException("backend down"))
                .when(backendApiClient)
                .awardEventPoints(eq(5L), anyList());

        callbackService.processEvent(eventRequest(
                1L,
                "{\"a\":\"award_points\",\"eventId\":5}",
                10L
        ));

        assertNotNull(sessionStorage.get(1L));
        verify(vkApiService).editMessage(
                1L, 10L, "Не удалось получить данные от backend. Попробуйте позже.",
                "participants-kb"
        );
    }

    @Test
    void profanityMessageIsDeletedAndWarnsWithoutRemovingUser() {
        when(profanityFilter.containsProfanity(anyString())).thenReturn(true);

        callbackService.processEvent(groupMessageRequest(42L, 100L));

        verify(vkApiService).deleteMessage(2_000_000_001L, 100L);
        verify(vkApiService).sendMessage(
                2_000_000_001L,
                "Сообщение удалено: нецензурная лексика."
        );
        verify(vkApiService, never()).removeChatUser(any(), any());
    }

    @Test
    void profanityDeleteFailureReportsError() {
        when(profanityFilter.containsProfanity(anyString())).thenReturn(true);
        doThrow(new RuntimeException("vk error"))
                .when(vkApiService)
                .deleteMessage(any(), any());

        callbackService.processEvent(groupMessageRequest(42L, 100L));

        verify(vkApiService).sendMessage(
                2_000_000_001L,
                "Не удалось удалить сообщение с нецензурной лексикой."
        );
        verify(vkApiService, never()).sendMessage(
                2_000_000_001L,
                "Сообщение удалено: нецензурная лексика."
        );
    }

    @Test
    void adminCanDeleteRepliedMessage() {
        callbackService.processEvent(messageRequest(
                1L,
                200L,
                "!delete",
                replyMessage(77L, 42L)
        ));

        verify(vkApiService).deleteMessage(2_000_000_001L, 77L);
        verify(vkApiService).deleteMessage(2_000_000_001L, 200L);
        verify(vkApiService).sendMessage(
                2_000_000_001L,
                "Сообщение удалено."
        );
    }

    @Test
    void deleteWithoutReplyDoesNotDeleteAnything() {
        callbackService.processEvent(messageRequest(
                1L,
                200L,
                "!delete",
                null
        ));

        verify(vkApiService, never()).deleteMessage(any(), any());
        verify(vkApiService).sendMessage(
                2_000_000_001L,
                "Ответьте на сообщение командой !delete."
        );
    }

    @Test
    void nonAdminCannotUseDeleteCommand() {
        callbackService.processEvent(messageRequest(
                2L,
                200L,
                "!delete",
                replyMessage(77L, 42L)
        ));

        verify(vkApiService, never()).deleteMessage(any(), any());
        verify(vkApiService).sendMessage(
                2_000_000_001L,
                "Команда доступна только администратору."
        );
    }

    @Test
    void adminCanKickRepliedUser() {
        callbackService.processEvent(messageRequest(
                1L,
                200L,
                "!kick",
                replyMessage(77L, 42L)
        ));

        verify(vkApiService).removeChatUser(2_000_000_001L, 42L);
        verify(vkApiService).deleteMessage(2_000_000_001L, 200L);
        verify(vkApiService).sendMessage(
                2_000_000_001L,
                "Участник исключён из беседы."
        );
    }

    @Test
    void deleteWorksWhenReplyHasNoPeerId() {
        callbackService.processEvent(messageRequest(
                1L,
                200L,
                "!delete",
                replyMessageWithoutPeer(77L, 42L)
        ));

        verify(vkApiService).deleteMessage(2_000_000_001L, 77L);
        verify(vkApiService).deleteMessage(2_000_000_001L, 200L);
    }

    @Test
    void kickWorksWhenReplyHasNoPeerId() {
        callbackService.processEvent(messageRequest(
                1L,
                200L,
                "!kick",
                replyMessageWithoutPeer(77L, 42L)
        ));

        verify(vkApiService).removeChatUser(2_000_000_001L, 42L);
        verify(vkApiService).deleteMessage(2_000_000_001L, 200L);
    }

    @Test
    void deleteCannotRemoveMessageFromAnotherChat() {
        callbackService.processEvent(messageRequest(
                1L,
                200L,
                "!delete",
                replyMessage(2_000_000_002L, 77L, 42L)
        ));

        verify(vkApiService, never()).deleteMessage(any(), any());
        verify(vkApiService).sendMessage(
                2_000_000_001L,
                "Можно удалить только сообщение из этой беседы."
        );
    }

    @Test
    void kickCannotUseReplyFromAnotherChat() {
        callbackService.processEvent(messageRequest(
                1L,
                200L,
                "!kick",
                replyMessage(2_000_000_002L, 77L, 42L)
        ));

        verify(vkApiService, never()).removeChatUser(any(), any());
        verify(vkApiService).sendMessage(
                2_000_000_001L,
                "Можно исключить только участника из этой беседы."
        );
    }

    @Test
    void kickWithoutReplyShowsHint() {
        callbackService.processEvent(messageRequest(
                1L,
                200L,
                "!kick",
                null
        ));

        verify(vkApiService, never()).removeChatUser(any(), any());
        verify(vkApiService).sendMessage(
                2_000_000_001L,
                "Ответьте на сообщение пользователя командой !kick."
        );
    }

    @Test
    void kickCannotRemoveAdmin() {
        callbackService.processEvent(messageRequest(
                1L,
                200L,
                "!kick",
                replyMessage(77L, 1L)
        ));

        verify(vkApiService, never()).removeChatUser(any(), any());
        verify(vkApiService).sendMessage(
                2_000_000_001L,
                "Нельзя исключить администратора."
        );
    }

    @Test
    void kickCannotRemoveCommunity() {
        callbackService.processEvent(messageRequest(
                1L,
                200L,
                "!kick",
                replyMessage(77L, -123L)
        ));

        verify(vkApiService, never()).removeChatUser(any(), any());
        verify(vkApiService).sendMessage(
                2_000_000_001L,
                "Нельзя исключить сообщество или бота."
        );
    }

    @Test
    void deserializesReplyMessage() throws Exception {
        String json = """
                {
                  "peer_id": 2000000001,
                  "from_id": 1,
                  "conversation_message_id": 200,
                  "text": "!delete",
                  "reply_message": {
                    "peer_id": 2000000001,
                    "from_id": 42,
                    "conversation_message_id": 77,
                    "text": "нарушение"
                  }
                }
                """;

        VkMessage message = objectMapper.readValue(json, VkMessage.class);

        assertNotNull(message.getReplyMessage());
        assertEquals(2_000_000_001L, message.getReplyMessage().getPeerId());
        assertEquals(77L, message.getReplyMessage().getConversationMessageId());
        assertEquals(42L, message.getReplyMessage().getFromId());
    }

    @Test
    void personalMessageShowsMainMenu() {
        VkMessage message = new VkMessage();
        message.setPeerId(1L);
        message.setFromId(1L);
        message.setText("привет");

        VkMessageObject object = new VkMessageObject();
        object.setMessage(message);

        VkCallbackRequest request = new VkCallbackRequest("message_new", object);

        assertEquals("ok", callbackService.processEvent(request));

        verify(vkApiService).sendMessage(
                1L, "Привет! Выберите действие:", "main");
    }

    private VkCallbackRequest groupMessageRequest(long fromId, long cmid) {
        return messageRequest(
                fromId,
                cmid,
                "нецензурное сообщение",
                null
        );
    }

    private VkCallbackRequest messageRequest(
            long fromId,
            long cmid,
            String text,
            VkMessage replyMessage
    ) {
        VkMessage message = new VkMessage();
        message.setPeerId(2_000_000_001L);
        message.setFromId(fromId);
        message.setConversationMessageId(cmid);
        message.setText(text);
        message.setReplyMessage(replyMessage);

        VkMessageObject object = new VkMessageObject();
        object.setMessage(message);

        return new VkCallbackRequest("message_new", object);
    }

    private VkMessage replyMessage(long cmid, long fromId) {
        return replyMessage(2_000_000_001L, cmid, fromId);
    }

    private VkMessage replyMessage(long peerId, long cmid, long fromId) {
        VkMessage reply = new VkMessage();
        reply.setPeerId(peerId);
        reply.setConversationMessageId(cmid);
        reply.setFromId(fromId);
        return reply;
    }

    private VkMessage replyMessageWithoutPeer(long cmid, long fromId) {
        VkMessage reply = new VkMessage();
        reply.setConversationMessageId(cmid);
        reply.setFromId(fromId);
        return reply;
    }

    private VkCallbackRequest eventRequest(
            long vkUserId,
            String payload,
            Long conversationMessageId
    ) {
        return eventRequest(1L, vkUserId, payload, conversationMessageId);
    }

    private VkCallbackRequest eventRequest(
            long peerId,
            long vkUserId,
            String payload,
            Long conversationMessageId
    ) {
        VkMessageObject object = new VkMessageObject();
        object.setPeerId(peerId);
        object.setUserId(vkUserId);
        object.setEventId("event-1");
        object.setPayload(objectMapper.readTree(payload));
        object.setConversationMessageId(conversationMessageId);

        return new VkCallbackRequest("message_event", object);
    }
}
