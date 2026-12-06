package com.tpu.volunteer.DTO;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDateTime;

@Getter
@Setter
public class UpdateEventRequest {

    @Pattern(regexp = ".*\\S.*", message = "Название не может быть пустым")
    @Size(max = 255, message = "Название не длиннее 255 символов")
    private String title;

    @Size(max = 255, message = "Описание не длиннее 255 символов")
    private String description;

    @Future(message = "Дата и время должны быть в будущем")
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
    private LocalDateTime dateTime;

    @Positive(message = "Количество участников должно быть положительным")
    @Max(value = 100_000, message = "Слишком большое количество участников")
    private Integer maxParticipants;

    @Positive(message = "Длительность должна быть положительной")
    @DecimalMax(value = "24.0", message = "Длительность не больше 24 часов")
    private Double durationHours;

    @Pattern(regexp = ".*\\S.*", message = "Место проведения не может быть пустым")
    @Size(max = 255, message = "Место проведения не длиннее 255 символов")
    private String location;

}