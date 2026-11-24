package com.tpu.volunteer.DTO;

import com.tpu.volunteer.entity.User;
import lombok.Getter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Getter
public class ProfileResponse {
    private final Long id;
    private final String groupUser;
    private final String school;
    private final String degree;
    private final String direction;
    private final String name;
    private final String surname;
    private final String email;
    private final String phoneNumber;
    private final Integer totalPoints;
    private final LocalDate birthDate;
    private final LocalDate registeredDate;
    private final List<ProfileEventResponse> myEvents;
    private final List<PointsTransactionResponse> recentPointsTransactions;
    private final String photoPath;

    public ProfileResponse(User user, List<ProfileEventResponse> myEvents, List<PointsTransactionResponse> recentPointsTransactions, String photoPath) {
        this.id = user.getId();
        this.groupUser = user.getGroupUser();
        this.school = user.getSchool();
        this.degree = user.getDegree();
        this.direction = user.getDirection();
        this.name = user.getName();
        this.surname = user.getSurname();
        this.email = user.getEmail();
        this.phoneNumber = user.getPhoneNumber();
        this.totalPoints = user.getTotalPoints();
        this.birthDate = user.getBirthDate();
        this.registeredDate = user.getRegisteredDate();
        this.myEvents = myEvents;
        this.recentPointsTransactions = recentPointsTransactions;
        this.photoPath = photoPath;
    }
}
