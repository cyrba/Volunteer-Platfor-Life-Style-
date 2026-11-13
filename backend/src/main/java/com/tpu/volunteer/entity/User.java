package com.tpu.volunteer.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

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

    @PrePersist
    protected void onCreate(){
        registeredDate = LocalDate.now();
        if(totalPoints == null){ totalPoints = 0;}
    }

}
