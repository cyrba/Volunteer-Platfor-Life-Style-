
package com.tpu.volunteer.service;

import com.tpu.volunteer.DTO.CreateEventRequest;
import com.tpu.volunteer.DTO.EventResponse;
import com.tpu.volunteer.DTO.UpdateEventRequest;
import com.tpu.volunteer.entity.Event;
import com.tpu.volunteer.entity.EventParticipant;
import com.tpu.volunteer.entity.User;
import com.tpu.volunteer.exception.ResourceConflictException;
import com.tpu.volunteer.exception.ResourceNotFoundException;
import com.tpu.volunteer.repository.EventParticipantRepository;
import com.tpu.volunteer.repository.EventRepository;
import com.tpu.volunteer.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Service
public class EventService {
    private final EventRepository eventRepository;
    private final FileStorageService fileStorageService;
    private final EventParticipantRepository eventParticipantRepository;
    private final UserRepository userRepository;

    public EventService(EventRepository eventRepository, FileStorageService fileStorageService, EventParticipantRepository eventParticipantRepository, UserRepository userRepository) {
        this.eventRepository = eventRepository;
        this.fileStorageService = fileStorageService;
        this.eventParticipantRepository = eventParticipantRepository;
        this.userRepository = userRepository;
    }

    public List<Event> getAllEvents(){
        return eventRepository.findAllByOrderByDateTimeDesc();
    }

    private Event findEventEntityById(Long id) {
        return eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Событие не найдено"));
    }

    public EventResponse getEventById(Long id) {
        Event event = findEventEntityById(id);

        long participantsCount = eventParticipantRepository.countByEventId(id);

        return new EventResponse(event, participantsCount);
    }

    public Event createEvent(CreateEventRequest request, MultipartFile photo) {
        String photoPath = fileStorageService.saveImage(photo);
        Event event = new Event(
                request.getTitle(),
                request.getDescription(),
                request.getDateTime(),
                request.getLocation(),
                request.getMaxParticipants(),
                request.getDurationHours(),
                photoPath
        );

        return eventRepository.save(event);
    }

    private User getCurrentUser() {
        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        String email = authentication.getName();

        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Пользователь не найден"));
    }

    @Transactional
    public void joinEvent(Long eventId) {
        Event event = findEventEntityById(eventId);
        User user = getCurrentUser();

        if (eventParticipantRepository.existsByEventIdAndUserId(eventId, user.getId())) {
            throw new ResourceConflictException("Вы уже записаны на это событие");
        }

        long participantsCount = eventParticipantRepository.countByEventId(eventId);

        if (participantsCount >= event.getMaxParticipants()) {
            throw new ResourceConflictException("На событии нет свободных мест");
        }

        EventParticipant participant = new EventParticipant(event, user);

        eventParticipantRepository.save(participant);
    }

    @Transactional
    public void cancelJoinEvent(Long eventId) {

        findEventEntityById(eventId);
        User user = getCurrentUser();

        if (!eventParticipantRepository.existsByEventIdAndUserId(eventId, user.getId())) {
            throw new ResourceConflictException("Вы не записаны на это событие");
        }

        eventParticipantRepository.deleteByEventIdAndUserId(eventId, user.getId());
    }

    @Transactional
    public void deleteEvent(Long id) {
        Event event = findEventEntityById(id);

        eventParticipantRepository.deleteAllByEventId(id);
        String oldPhotoPath = event.getPhotoPath();

        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        fileStorageService.deleteImage(oldPhotoPath);
                    }
                }
        );

        eventRepository.delete(event);
    }

    @Transactional
    public Event updateEvent(Long id, UpdateEventRequest request, MultipartFile photo) {
        Event event = findEventEntityById(id);

        event.updateEvent(request);

        if (photo != null && !photo.isEmpty()) {
            String oldPhotoPath = event.getPhotoPath();

            String newPhotoPath = fileStorageService.saveImage(photo);

            event.setPhotoPath(newPhotoPath);

            if (oldPhotoPath != null) {
                TransactionSynchronizationManager.registerSynchronization(
                        new TransactionSynchronization() {
                            @Override
                            public void afterCommit() {
                                fileStorageService.deleteImage(oldPhotoPath);
                            }
                        }
                );
            }
        }

        return event;
    }

}
