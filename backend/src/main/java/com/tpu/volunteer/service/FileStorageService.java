
package com.tpu.volunteer.service;

import com.tpu.volunteer.exception.FileStorageException;
import com.tpu.volunteer.exception.InvalidFileException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {

    private final Path uploadDirectory;
    private final Path profileDirectory;

    private static final Set<String> ALLOWED_TYPES =
            Set.of("image/jpeg", "image/png", "image/webp");

    public FileStorageService(
            @Value("${app.upload.dir}") String uploadDirectory,
            @Value("${app.upload.profile-dir}") String profileDirectory
    ) {
        this.uploadDirectory = Paths.get(uploadDirectory)
                .toAbsolutePath()
                .normalize();

        this.profileDirectory = Paths.get(profileDirectory)
                .toAbsolutePath()
                .normalize();
    }

    public String saveImage(MultipartFile file) {
        return saveImage(file, uploadDirectory, "uploads/events/");
    }

    public String saveProfileImage(MultipartFile file) {
        return saveImage(file, profileDirectory, "uploads/profiles/");
    }

    private String saveImage(
            MultipartFile file,
            Path directory,
            String relativePath
    ) {
        if (file == null || file.isEmpty()) {
            throw new InvalidFileException("Фото не выбрано");
        }

        if (file.getContentType() == null ||
                !ALLOWED_TYPES.contains(file.getContentType())) {
            throw new InvalidFileException("Разрешены JPEG, PNG и WEBP");
        }

        String originalName = file.getOriginalFilename();
        String extension = "";

        if (originalName != null && originalName.lastIndexOf(".") >= 0) {
            extension = originalName.substring(originalName.lastIndexOf("."))
                    .toLowerCase();
        }

        if (!Set.of(".jpg", ".jpeg", ".png", ".webp").contains(extension)) {
            throw new InvalidFileException("Разрешены JPEG, PNG и WEBP");
        }

        String fileName = UUID.randomUUID() + extension;

        try {
            Files.createDirectories(directory);

            Path destination = directory.resolve(fileName).normalize();

            if (!destination.startsWith(directory)) {
                throw new InvalidFileException("Недопустимый путь");
            }

            file.transferTo(destination);

            return relativePath + fileName;

        } catch (IOException e) {
            throw new FileStorageException("Не удалось загрузить файл", e);
        }
    }

    public void deleteImage(String photoPath) {
        if (photoPath == null || photoPath.isBlank()) {
            return;
        }

        try {
            Path filePath;

            if (photoPath.startsWith("uploads/profiles/")) {
                filePath = profileDirectory.resolve(
                        Paths.get(photoPath).getFileName().toString()
                ).normalize();
            } else if (photoPath.startsWith("uploads/events/")) {
                filePath = uploadDirectory.resolve(
                        Paths.get(photoPath).getFileName().toString()
                ).normalize();
            } else {
                throw new InvalidFileException("Недопустимый путь");
            }

            if (!filePath.startsWith(uploadDirectory)
                    && !filePath.startsWith(profileDirectory)) {
                throw new InvalidFileException("Недопустимый путь");
            }

            Files.deleteIfExists(filePath);

        } catch (IOException e) {
            throw new FileStorageException("Не удалось удалить фотографию", e);
        }
    }
}
