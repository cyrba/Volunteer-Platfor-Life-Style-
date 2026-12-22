package ru.volunteer.vkbot.kafka;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.*;
import java.util.Properties;

/** Состояние создания бесед на диске: переживает перезапуск и защищает от дублей. */
@Component
public class ChatStateStore {
    private final Path dir;

    public ChatStateStore(@Value("${app.chat-state.dir:state}") String dir) {
        this.dir = Path.of(dir);
    }

    public Properties load(long eventId) {
        Properties state = new Properties();
        Path file = dir.resolve(eventId + ".properties");
        if (Files.exists(file)) {
            try (var reader = Files.newBufferedReader(file)) {
                state.load(reader);
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        }
        return state;
    }

    public void save(long eventId, Properties state) {
        try {
            Files.createDirectories(dir);
            Path tmp = dir.resolve(eventId + ".tmp");
            try (var writer = Files.newBufferedWriter(tmp)) {
                state.store(writer, null);
            }
            Files.move(tmp, dir.resolve(eventId + ".properties"),
                    StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
