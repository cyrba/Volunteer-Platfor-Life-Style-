package ru.volunteer.vkbot.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cglib.core.TinyBitSet;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import ru.volunteer.vkbot.DTO.VkChatCreationResponse;
import ru.volunteer.vkbot.exception.VkApiException;
import tools.jackson.databind.JsonNode;

import java.util.concurrent.ThreadLocalRandom;

@Service
public class VkApiService {
    private static final Logger log = LoggerFactory.getLogger(VkApiService.class);

    @Value("${vk.group-id}")
    private Long groupId;
    @Value("${vk.admin-id}")
    private Long adminId;

    @Value("${vk.access-token}")
    private String accessToken;
    private static final long MAX_USER_PEER_ID = 2_000_000_000L;

    private final RestClient restClient = RestClient.create();

    public void sendMessage(Long peerId, String message) {
        sendMessage(peerId, message, null);
    }

    public void sendMessage(Long peerId, String message, String keyboard) {

        MultiValueMap<String, String> params = new LinkedMultiValueMap<>();

        params.add("access_token", accessToken);
        params.add("peer_id", peerId.toString());
        params.add("random_id",
                String.valueOf(ThreadLocalRandom.current().nextInt(1, Integer.MAX_VALUE)));
        params.add("message", message);
        params.add("v", "5.199");
        if (keyboard != null && !keyboard.isBlank()) {
            params.add("keyboard", keyboard);
        }

        JsonNode response = call("messages.send", params);

        log.info("messages.send: {}", response);
    }

    public void editMessage(Long peerId, Long cmid, String message, String keyboard) {

        MultiValueMap<String, String> params = new LinkedMultiValueMap<>();

        params.add("access_token", accessToken);
        params.add("peer_id", peerId.toString());
        params.add("cmid", cmid.toString());
        params.add("message", message);
        params.add("keyboard", keyboard);
        params.add("v", "5.199");

        JsonNode response = call("messages.edit", params);

        log.info("messages.edit: {}", response);
    }

    public void sendMessageEventAnswer(String eventId, Long userId, Long peerId, String eventData) {

        MultiValueMap<String, String> params = new LinkedMultiValueMap<>();

        params.add("access_token", accessToken);
        params.add("event_id", eventId);
        params.add("user_id", userId.toString());
        params.add("peer_id", peerId.toString());
        params.add("event_data", eventData);
        params.add("v", "5.199");

        JsonNode response = call("messages.sendMessageEventAnswer", params);

        log.info("messages.sendMessageEventAnswer: {}", response);
    }

    private JsonNode call(String method, MultiValueMap<String, String> params) {
        JsonNode response = restClient.post()
                .uri("https://api.vk.com/method/" + method)
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(params)
                .retrieve()
                .body(JsonNode.class);

        if (response == null) {
            throw new VkApiException(method + ": пустой ответ VK API");
        }

        if (response.has("error")) {
            JsonNode error = response.get("error");
            int code = error.has("error_code") ? error.get("error_code").asInt() : -1;
            String message = error.path("error_msg").asText();

            log.error("VK API {} вернул ошибку {}: {}", method, code, message);
            throw new VkApiException(code, message);
        }

        return response.get("response");
    }
    public String getUserInfo(String screenName) {

        MultiValueMap<String, String> params = new LinkedMultiValueMap<>();

        params.add("access_token", accessToken);
        params.add("user_ids", screenName);
        params.add("v", "5.199");

        String response = restClient.post()
                .uri("https://api.vk.com/method/users.get")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(params)
                .retrieve()
                .body(String.class);

        System.out.println("Информация о пользователе: " + response);

        return response;
    }
    public Long createChat(String title) {

        MultiValueMap<String, String> params = new LinkedMultiValueMap<>();

        params.add("access_token", accessToken);
        params.add("user_ids", adminId.toString());
        params.add("title", title);
        params.add("group_id", groupId.toString());
        params.add("v", "5.199");

        JsonNode response = call("messages.createChat", params);

        if (!response.has("chat_id")) {
            throw new VkApiException("VK не вернул chat_id при создании беседы");
        }

        Long chatId = response.get("chat_id").asLong();

        log.info("Создана беседа VK: chatId={}, title={}", chatId, title);

        return chatId;
    }
    public void testChat(Long chatId) {
        MultiValueMap<String, String> params = new LinkedMultiValueMap<>();

        params.add("access_token", accessToken);
        params.add("chat_id", chatId.toString());
        params.add("v", "5.199");

        String response = restClient.post()
                .uri("https://api.vk.com/method/messages.getChat")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(params)
                .retrieve()
                .body(String.class);

        System.out.println("Информация о беседе: " + response);
    }
    public String getInviteLink(Long peerId) {
        MultiValueMap<String, String> params = new LinkedMultiValueMap<>();

        params.add("access_token", accessToken);
        params.add("peer_id", peerId.toString());
        params.add("v", "5.199");

        JsonNode response = call("messages.getInviteLink", params);

        String link = response.path("link").asText();

        if (link.isBlank()) {
            throw new VkApiException("VK не вернул ссылку на беседу");
        }


        System.out.println("Ссылка на беседу: " + response);

        return link;
    }
    public void getConversationMembers(Long peerId) {
        MultiValueMap<String, String> params = new LinkedMultiValueMap<>();

        params.add("access_token", accessToken);
        params.add("peer_id", peerId.toString());
        params.add("group_id", groupId.toString());
        params.add("extended", "1");
        params.add("v", "5.199");

        String response = restClient.post()
                .uri("https://api.vk.com/method/messages.getConversationMembers")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(params)
                .retrieve()
                .body(String.class);

        System.out.println("Участники беседы: " + response);
    }
    public void deleteMessage(Long peerId, Long cmid) {
        deleteMessage(peerId, cmid, true);
    }

    public void deleteMessage(Long peerId, Long cmid, boolean deleteForAll) {

        MultiValueMap<String, String> params = new LinkedMultiValueMap<>();

        params.add("access_token", accessToken);
        params.add("peer_id", peerId.toString());
        params.add("cmids", cmid.toString());
        params.add("delete_for_all", deleteForAll ? "1" : "0");
        params.add("v", "5.199");

        JsonNode response = call("messages.delete", params);

        log.info("messages.delete: peerId={}, cmid={}, response={}",
                peerId, cmid, response);
    }

    public void removeChatUser(Long peerId, Long userId) {
        if (peerId == null || peerId <= MAX_USER_PEER_ID || userId == null) {
            throw new VkApiException(
                    "Некорректные параметры исключения пользователя из беседы"
            );
        }

        long chatId = peerId - MAX_USER_PEER_ID;

        MultiValueMap<String, String> params = new LinkedMultiValueMap<>();

        params.add("access_token", accessToken);
        params.add("chat_id", String.valueOf(chatId));
        params.add("user_id", userId.toString());
        params.add("v", "5.199");

        JsonNode response = call("messages.removeChatUser", params);

        log.info("messages.removeChatUser: peerId={}, userId={}, response={}",
                peerId, userId, response);
    }
    public VkChatCreationResponse createEventChat(String title){

        Long chatId = createChat(title);

        Long peerId = MAX_USER_PEER_ID + chatId;

        String link = getInviteLink(peerId);

        VkChatCreationResponse response = new VkChatCreationResponse(link, chatId, peerId);
        return response;

    }

}