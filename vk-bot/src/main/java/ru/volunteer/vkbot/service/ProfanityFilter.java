
package ru.volunteer.vkbot.service;

import lombok.NoArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.Locale;
import java.util.Set;
@NoArgsConstructor
@Component
public class ProfanityFilter {

    private static final Set<String> BAD_WORDS = Set.of(
            "блядь",
            "блять",
            "сука",
            "хуй",
            "хуе",
            "хуя",
            "пизда",
            "пиздец",
            "ебать",
            "еблан",
            "мудак",
            "гандон"
    );

    public boolean containsProfanity(String text) {
        if (text == null || text.isBlank()) {
            return false;
        }

        String normalized = text.toLowerCase(Locale.ROOT)
                .replaceAll("[^а-яё]", " ")
                .trim();

        if (normalized.isEmpty()) {
            return false;
        }

        return Arrays.stream(normalized.split("\\s+"))
                .anyMatch(BAD_WORDS::contains);
    }
}
