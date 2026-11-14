package com.tpu.volunteer.DTO;

import lombok.Getter;
import lombok.Setter;
import org.openapitools.jackson.nullable.JsonNullable;

import java.time.LocalDate;
@Setter
@Getter
public class UpdateProfileRequest {
    private JsonNullable<String> groupUser = JsonNullable.undefined();
    private JsonNullable<String> school = JsonNullable.undefined();
    private JsonNullable<String> degree = JsonNullable.undefined();
    private JsonNullable<String> direction = JsonNullable.undefined();
    private JsonNullable<String> name = JsonNullable.undefined();
    private JsonNullable<String> surname = JsonNullable.undefined();
    private JsonNullable<String> phoneNumber = JsonNullable.undefined();
    private JsonNullable<LocalDate> birthDate = JsonNullable.undefined();
}
