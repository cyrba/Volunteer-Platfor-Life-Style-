package ru.volunteer.vkbot.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ProfanityFilterTest {

    private final ProfanityFilter filter = new ProfanityFilter();

    @Test
    void detectsPlainWord() {
        assertTrue(filter.containsProfanity("ты блядь"));
    }

    @Test
    void detectsDifferentCaseAndRepeatedLetters() {
        assertTrue(filter.containsProfanity("БЛЯЯЯДЬ"));
    }

    @Test
    void detectsWordSplitBySpaces() {
        assertTrue(filter.containsProfanity("б л я д ь"));
    }

    @Test
    void detectsLatinLookalikes() {
        assertTrue(filter.containsProfanity("cука"));
        assertTrue(filter.containsProfanity("xyй"));
    }

    @Test
    void detectsDigitReplacements() {
        assertTrue(filter.containsProfanity("п1зда"));
    }

    @Test
    void detectsStemInsideLongerWord() {
        assertTrue(filter.containsProfanity("заебали"));
        assertTrue(filter.containsProfanity("ебать"));
    }

    @Test
    void allowsNormalText() {
        assertFalse(filter.containsProfanity("Привет, как дела?"));
        assertFalse(filter.containsProfanity("сукно"));
        assertFalse(filter.containsProfanity("бляха"));
        assertFalse(filter.containsProfanity("колебание"));
        assertFalse(filter.containsProfanity("колебался"));
        assertFalse(filter.containsProfanity("сучковатый"));
        assertFalse(filter.containsProfanity("стебать"));
    }

    @Test
    void ignoresNullOrBlank() {
        assertFalse(filter.containsProfanity(null));
        assertFalse(filter.containsProfanity("   "));
    }
}
