package com.tpu.volunteer.DTO;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
public class UpdateProfileRequest {
    private String groupUser;
    private String school;
    private String degree;
    private String direction;
    private String name;
    private String surname;
    private String phoneNumber;
    private LocalDate birthDate;
}