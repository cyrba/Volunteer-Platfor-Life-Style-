package com.tpu.volunteer.entity;

import jakarta.persistence.*;
import lombok.Getter;
@Getter
@Entity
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

    public User(String name, String surname, String email, String passwordHash, String role) {
        this.name = name;
        this.surname = surname;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
    }


    public User() {
    }
}
