package ru.volunteer.vkbot.service;

import lombok.NoArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@NoArgsConstructor
@Component
public class ProfanityFilter {

    private static final List<String> BAD_WORDS = List.of(
            "бляд",
            "блят",
            "сука",
            "суки",
            "хуй",
            "хуя",
            "хуе",
            "хуё",
            "пизд",
            "еблан",
            "мудак",
            "гандон",
            "долбоеб",
            "заеб"
    );

    private static final List<String> BAD_WORD_PREFIXES = List.of(
            "еба",
            "ебу",
            "ебё",
            "ебет",
            "ебут",
            "ебля"
    );

    private static final Map<Character, Character> LOOKALIKES = Map.ofEntries(
            Map.entry('a', 'а'),
            Map.entry('b', 'б'),
            Map.entry('c', 'с'),
            Map.entry('d', 'д'),
            Map.entry('e', 'е'),
            Map.entry('f', 'ф'),
            Map.entry('g', 'г'),
            Map.entry('h', 'н'),
            Map.entry('i', 'и'),
            Map.entry('k', 'к'),
            Map.entry('l', 'л'),
            Map.entry('m', 'м'),
            Map.entry('o', 'о'),
            Map.entry('p', 'р'),
            Map.entry('s', 'с'),
            Map.entry('t', 'т'),
            Map.entry('x', 'х'),
            Map.entry('y', 'у'),
            Map.entry('0', 'о'),
            Map.entry('1', 'и'),
            Map.entry('3', 'з'),
            Map.entry('4', 'ч'),
            Map.entry('6', 'б'),
            Map.entry('8', 'в')
    );

    public boolean containsProfanity(String text) {
        if (text == null || text.isBlank()) {
            return false;
        }

        List<String> words = normalizeWords(text);

        if (words.isEmpty()) {
            return false;
        }

        String compact = String.join("", words);

        boolean containsBadWord = BAD_WORDS.stream()
                .anyMatch(compact::contains);

        boolean startsWithBadPrefix = words.stream()
                .anyMatch(word -> BAD_WORD_PREFIXES.stream()
                        .anyMatch(word::startsWith));

        return containsBadWord || startsWithBadPrefix;
    }

    private List<String> normalizeWords(String text) {
        List<String> words = new ArrayList<>();
        StringBuilder currentWord = new StringBuilder();

        for (char original : text.toLowerCase(Locale.ROOT).toCharArray()) {
            char replacement = LOOKALIKES.getOrDefault(original, original);

            if (!isCyrillicLetter(replacement)) {
                addWord(words, currentWord);
                continue;
            }

            if (currentWord.length() > 0
                    && currentWord.charAt(currentWord.length() - 1) == replacement) {
                continue;
            }

            currentWord.append(replacement);
        }

        addWord(words, currentWord);

        return words;
    }

    private void addWord(List<String> words, StringBuilder currentWord) {
        if (currentWord.length() == 0) {
            return;
        }

        words.add(currentWord.toString());
        currentWord.setLength(0);
    }

    private boolean isCyrillicLetter(char character) {
        return (character >= 'а' && character <= 'я') || character == 'ё';
    }
}
