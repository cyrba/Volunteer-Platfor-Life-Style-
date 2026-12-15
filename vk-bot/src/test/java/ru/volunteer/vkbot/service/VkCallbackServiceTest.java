package ru.volunteer.vkbot.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import ru.volunteer.vkbot.DTO.VkCallbackRequest;
import ru.volunteer.vkbot.DTO.VkMessage;
import ru.volunteer.vkbot.DTO.VkMessageObject;
import ru.volunteer.vkbot.keyboard.VkKeyboardFactory;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class VkCallbackServiceTest {

    private final ObjectMapper objectMapper = JsonMapper.builder().build();

    private VkApiService vkApiService;
    private VkKeyboardFactory keyboardFactory;
    private CallbackPayloadCodec payloadCodec;
    private VkCallbackService callbackService;
    private ProfanityFilter profanityFilter;


    @BeforeEach
    void setUp() {
        vkApiService = mock(VkApiService.class);
        keyboardFactory = mock(VkKeyboardFactory.class);
        payloadCodec = mock(CallbackPayloadCodec.class);
        profanityFilter =mock(ProfanityFilter.class);
        callbackService = new VkCallbackService(
                vkApiService,
                keyboardFactory,
                payloadCodec,
                objectMapper,
                profanityFilter

        );

        ReflectionTestUtils.setField(callbackService, "vkSecret", "secret");
        ReflectionTestUtils.setField(callbackService, "vkConfirmationCode", "confirm");
        ReflectionTestUtils.setField(callbackService, "groupId", 244188319L);
        ReflectionTestUtils.setField(callbackService, "adminId", 538764480L);
    }

    @Test
    void ignoresEventsFromGroupChat() {
        VkCallbackRequest request = eventRequest(2_000_000_001L, "{\"a\":\"events\"}", 10L);

        assertEquals("ok", callbackService.processEvent(request));

        verifyNoInteractions(vkApiService, keyboardFactory, payloadCodec);
    }

    @Test
    void answersUnknownPayloadWithoutEditingMessage() {
        when(payloadCodec.decode(any())).thenReturn(Optional.empty());

        VkCallbackRequest request = eventRequest(1L, "{\"a\":\"unknown\"}", 10L);

        assertEquals("ok", callbackService.processEvent(request));

        verify(vkApiService).sendMessageEventAnswer(
                eq("event-1"), eq(1L), eq(1L), contains("show_snackbar"));
        verify(vkApiService, never()).editMessage(any(), any(), anyString(), anyString());
    }

    @Test
    void opensEventsScreenAndEditsOriginalMessage() {
        when(payloadCodec.decode(any())).thenReturn(Optional.of(BotAction.EVENTS));
        when(keyboardFactory.mainMenu()).thenReturn("{\"inline\":true,\"buttons\":[]}");

        VkCallbackRequest request = eventRequest(1L, "{\"a\":\"events\"}", 10L);

        assertEquals("ok", callbackService.processEvent(request));

        verify(vkApiService).sendMessageEventAnswer(
                eq("event-1"), eq(1L), eq(1L), contains("show_snackbar"));
        verify(vkApiService).editMessage(
                1L, 10L, "Здесь будет список ваших мероприятий",
                "{\"inline\":true,\"buttons\":[]}");
    }

    @Test
    void personalMessageShowsMainMenu() {
        when(keyboardFactory.mainMenu()).thenReturn("{\"inline\":true,\"buttons\":[]}");

        VkMessage message = new VkMessage();
        message.setPeerId(1L);
        message.setFromId(1L);
        message.setText("привет");

        VkMessageObject object = new VkMessageObject();
        object.setMessage(message);

        VkCallbackRequest request = new VkCallbackRequest("message_new", object);

        assertEquals("ok", callbackService.processEvent(request));

        verify(vkApiService).sendMessage(
                1L, "Привет! Выберите действие:", "{\"inline\":true,\"buttons\":[]}");
    }

    private VkCallbackRequest eventRequest(long peerId, String payload, Long conversationMessageId) {
        VkMessageObject object = new VkMessageObject();
        object.setPeerId(peerId);
        object.setUserId(1L);
        object.setEventId("event-1");
        object.setPayload(objectMapper.readTree(payload));
        object.setConversationMessageId(conversationMessageId);

        return new VkCallbackRequest("message_event", object);
    }
}
