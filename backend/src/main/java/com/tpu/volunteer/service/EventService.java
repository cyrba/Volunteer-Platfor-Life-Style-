package com.tpu.volunteer.service;
import com.tpu.volunteer.DTO.CreateEventRequest;
import com.tpu.volunteer.entity.Event;
import com.tpu.volunteer.repository.EventRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Service
public class EventService {
    private final EventRepository eventRepository;
    private final FileStorageService fileStorageService;

    public EventService(EventRepository eventRepository, FileStorageService fileStorageService) {
        this.eventRepository = eventRepository;
        this.fileStorageService = fileStorageService;
    }
    public List<Event> getAllEvents(){
        return eventRepository.findAll();
    }
    public Event createEvent(CreateEventRequest request, MultipartFile photo) {
        String photoPath = fileStorageService.saveImage(photo);
        Event event = new Event(
                request.getTitle(),
                request.getDescription(),
                request.getDateTime(),
                request.getLocation(),
                request.getMaxParticipants(),
                request.getPoints(),
                photoPath
        );

        return eventRepository.save(event);
    }
}
