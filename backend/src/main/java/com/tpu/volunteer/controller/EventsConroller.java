package com.tpu.volunteer.controller;

import com.tpu.volunteer.DTO.CreateEventRequest;
import com.tpu.volunteer.entity.Event;
import com.tpu.volunteer.repository.EventRepository;
import com.tpu.volunteer.service.EventService;
import com.tpu.volunteer.service.FileStorageService;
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
    public List<Event> getAllEvents(){
        return eventService.getAllEvents();
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public Event createEvent(@ModelAttribute CreateEventRequest request,
                             @RequestParam("photo") MultipartFile photo){
        return eventService.createEvent(request, photo);
    }
}
