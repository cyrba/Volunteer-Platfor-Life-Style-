package com.tpu.volunteer.controller;

import com.tpu.volunteer.DTO.CreateEventRequest;
import com.tpu.volunteer.DTO.EventParticipantResponse;
import com.tpu.volunteer.DTO.EventResponse;
import com.tpu.volunteer.DTO.JoinEventResponse;
import com.tpu.volunteer.DTO.UpdateEventRequest;
import com.tpu.volunteer.entity.Event;
import com.tpu.volunteer.repository.EventRepository;
import com.tpu.volunteer.service.EventService;
import com.tpu.volunteer.service.FileStorageService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/events")
public class EventsConroller {
    public final EventService eventService;

    public EventsConroller(EventService eventService, EventRepository eventRepository, FileStorageService fileStorageService) {
        this.eventService = eventService;
    }

    @GetMapping
    public List<EventResponse> getAllEvents() {
        return eventService.getAllEvents();
    }
    @GetMapping("/{id}")
    public EventResponse getEventById(@PathVariable Long id) {
        return eventService.getEventById(id);
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Event createEvent(@Valid @ModelAttribute CreateEventRequest request,
                             @RequestParam("photo") MultipartFile photo){
        return eventService.createEvent(request, photo);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.OK)
    public void deleteEvent(@PathVariable Long id){eventService.deleteEvent(id);}

    @PatchMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.OK)
    public Event updateEvent(
            @PathVariable Long id,
            @Valid @ModelAttribute UpdateEventRequest request,
            @RequestParam(value = "photo", required = false) MultipartFile photo) {
        return eventService.updateEvent(id, request, photo);
    }

    @PostMapping("/{id}/join")
    public JoinEventResponse joinEvent(@PathVariable Long id) {
        return eventService.joinEvent(id);
    }

    @DeleteMapping("/{id}/join")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancelJoinEvent(@PathVariable Long id) {
        eventService.cancelJoinEvent(id);
    }
    @GetMapping("/{id}/participants")
    public List<EventParticipantResponse> getEventParticipants(@PathVariable Long id) {
        return eventService.getEventParticipants(id);
    }

    @DeleteMapping("/{id}/participants/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeEventParticipant(
            @PathVariable Long id,
            @PathVariable Long userId
    ) {
        eventService.removeEventParticipant(id, userId);
    }

}
