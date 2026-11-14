package com.tpu.volunteer.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {
    private final Path uploadDirectory;
    private static final Set<String> ALLOWED_TYPES = Set.of("image/jpeg", "image/png", "image/webp");


    public FileStorageService(
            @Value("${app.upload.dir}") String uploadDirectory
    ) {
        this.uploadDirectory = Paths.get(uploadDirectory)
                .toAbsolutePath()
                .normalize();
    }
    public String saveImage(MultipartFile file){
        if(file == null || file.isEmpty()){
            throw new IllegalArgumentException("Фото не выбрано");
        }
        if(!ALLOWED_TYPES.contains(file.getContentType())){
            throw new IllegalArgumentException("Разрешены JPEG, PNG и WEBP");

        }
        String originalName = file.getOriginalFilename();
        String extension = "";
        if(originalName != null && originalName.lastIndexOf(".") >= 0){
            extension = originalName.substring(originalName.lastIndexOf(".")).toLowerCase();
        }
        if(!Set.of(".jpg", ".jpeg", ".png", ".webp").contains(extension)){
            throw new IllegalArgumentException("Разрешены JPEG, PNG и WEBP");
        }
        String fileName = UUID.randomUUID() + extension;
        try{
            Files.createDirectories(uploadDirectory);
            Path destination = uploadDirectory.resolve(fileName)
                    .normalize();
            if(!destination.startsWith(uploadDirectory)){
                throw new IllegalArgumentException("Недопустимый путь");
            }
            file.transferTo(destination);
            return "uploads/events/" + fileName;

        } catch (IOException e) {
            throw new RuntimeException("Неудалось загрузить файл", e);
        }
    }
    public void deleteImage(String photoPath) {
        if (photoPath == null || photoPath.isBlank()) {
            return;
        }

        try {
            String fileName = Paths.get(photoPath).getFileName().toString();

            Path filePath = uploadDirectory.resolve(fileName).normalize();

            if (!filePath.startsWith(uploadDirectory)) {
                throw new IllegalArgumentException("Недопустимый путь");
            }

            Files.deleteIfExists(filePath);

        } catch (IOException e) {
            throw new RuntimeException("Не удалось удалить фотографию", e);
        }
    }
}
