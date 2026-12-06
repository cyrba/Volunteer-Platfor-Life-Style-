package com.tpu.volunteer.DTO;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.LocalDateTime;

@Getter
@Setter
public class CreateEventRequest {
    @NotBlank(message = "Название обязательно")
    @Size(max = 255, message = "Название не длиннее 255 символов")
    private String title;

    @Size(max = 255, message = "Описание не длиннее 255 символов")
    private String description;

    @NotNull(message = "Дата и время обязательны")
    @Future(message = "Дата и время должны быть в будущем")
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
    private LocalDateTime dateTime;

    @NotNull(message = "Количество участников обязательно")
    @Positive(message = "Количество участников должно быть положительным")
    @Max(value = 100_000, message = "Слишком большое количество участников")
    private Integer maxParticipants;

    @NotBlank(message = "Место проведения обязательно")
    @Size(max = 255, message = "Место проведения не длиннее 255 символов")
    private String location;

    @NotNull(message = "Длительность обязательна")
    @Positive(message = "Длительность должна быть положительной")
    @DecimalMax(value = "24.0", message = "Длительность не больше 24 часов")
    private Double durationHours;
}
