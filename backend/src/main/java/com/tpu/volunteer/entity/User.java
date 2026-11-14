package com.tpu.volunteer.entity;

import com.tpu.volunteer.DTO.UpdateProfileRequest;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
@Getter
@Entity
@NoArgsConstructor
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String groupUser;
    private String school;
    private String degree;
    private String direction;
    private String name;
    private String surname;
    private String email;
    private String passwordHash;
    private String phoneNumber;
    private String role;
    private Integer totalPoints;
    private LocalDate birthDate;
    private LocalDate registeredDate;

    public User(String name, String surname, String email, String passwordHash, String role) {
        this.name = name;
        this.surname = surname;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
        this.totalPoints = 0;
    }

    public void setGroupUser(String groupUser) {
        this.groupUser = groupUser;
    }

    public void setSchool(String school) {
        this.school = school;
    }

    public void setDegree(String degree) {
        this.degree = degree;
    }

    public void setDirection(String direction) {
        this.direction = direction;
    }

    public void setName(String name) {
        this.name = name;
    }

    public void setSurname(String surname) {
        this.surname = surname;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public void setBirthDate(LocalDate birthDate) {
        this.birthDate = birthDate;
    }

    @PrePersist
    protected void onCreate(){
        registeredDate = LocalDate.now();
        if(totalPoints == null){ totalPoints = 0;}
    }

    public void updateProfile(UpdateProfileRequest request){
        if (request.getName().isPresent()) {
            setName(request.getName().get());
        }
        if (request.getGroupUser().isPresent()) {
            setGroupUser(request.getGroupUser().get());
        }
        if (request.getSchool().isPresent()) {
            setSchool(request.getSchool().get());
        }
        if (request.getDegree().isPresent()) {
            setDegree(request.getDegree().get());
        }
        if (request.getDirection().isPresent()) {
            setDirection(request.getDirection().get());
        }
        if (request.getSurname().isPresent()) {
            setSurname(request.getSurname().get());
        }
        if (request.getPhoneNumber().isPresent()) {
            setPhoneNumber(request.getPhoneNumber().get());
        }
        if (request.getBirthDate().isPresent()) {
            setBirthDate(request.getBirthDate().get());
        }

    }




}
