
package com.tpu.volunteer.controller;

import com.tpu.volunteer.DTO.AwardEventRequest;
import com.tpu.volunteer.DTO.BotEventParticipantResponse;
import com.tpu.volunteer.DTO.BotEventResponse;
import com.tpu.volunteer.service.EventService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/internal/vk")
@RequiredArgsConstructor
public class InternalVkController {

    private final EventService eventService;

    @GetMapping("/events")
    public ResponseEntity<List<BotEventResponse>> getEventsAwaitingPoints() {
        return ResponseEntity.ok(
                eventService.getEventsAwaitingPoints()
        );
    }

    @GetMapping("/events/{eventId}/participants")
    public ResponseEntity<List<BotEventParticipantResponse>> getParticipants(
            @PathVariable Long eventId
    ) {
        return ResponseEntity.ok(
                eventService.getBotEventParticipants(eventId)
        );
    }

    @PostMapping("/events/{eventId}/award")
    public ResponseEntity<Void> awardPoints(
            @PathVariable Long eventId,
            @RequestBody AwardEventRequest request
    ) {
        eventService.awardEventPoints(
                eventId,
                request.getAttendedUserIds()
        );

        return ResponseEntity.ok().build();
    }
}
