
package com.tpu.volunteer.entity;

import com.tpu.volunteer.DTO.UpdateProfileRequest;
import com.tpu.volunteer.repository.PointsTransactionRepository;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;

@Getter
@Entity
@NoArgsConstructor
@Table(name = "users")
public class User {
    @OneToMany(mappedBy = "user")
    private List<PointsTransaction> pointsTransactions = new ArrayList<>();

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Integer totalPoints = 0;

    public void setTotalPoints(Integer totalPoints) {
        this.totalPoints = totalPoints;
    }
    @Column(unique = true)
    private String tpuUserId;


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

    private LocalDate birthDate;
    private LocalDate registeredDate;
    private String photoPath;

    public User(String email, String passwordHash, String role) {
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;

    }

    public User(String tpuUserId, String email, String name, String surname, String role) {
        this.tpuUserId = tpuUserId;
        this.email = email;
        this.name = name;
        this.surname = surname;
        this.role = role;
    }

    public void setGroupUser(String groupUser) {
        this.groupUser = groupUser;
    }
    public void setPhotoPath(String photoPath) {
        this.photoPath = photoPath;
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
    protected void onCreate() {
        registeredDate = LocalDate.now(ZoneId.of("Asia/Tomsk"));

    }

    public void updateProfile(UpdateProfileRequest request) {
        if (request.getName() != null) {
            setName(request.getName());
        }
        if (request.getGroupUser() != null) {
            setGroupUser(request.getGroupUser());
        }
        if (request.getSchool() != null) {
            setSchool(request.getSchool());
        }
        if (request.getDegree() != null) {
            setDegree(request.getDegree());
        }
        if (request.getDirection() != null) {
            setDirection(request.getDirection());
        }
        if (request.getSurname() != null) {
            setSurname(request.getSurname());
        }
        if (request.getPhoneNumber() != null) {
            setPhoneNumber(request.getPhoneNumber());
        }
        if (request.getBirthDate() != null) {
            setBirthDate(request.getBirthDate());
        }
    }

}
