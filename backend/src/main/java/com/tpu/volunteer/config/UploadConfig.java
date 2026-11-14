package com.tpu.volunteer.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;
import java.nio.file.Paths;

@id117141452 (@Configuration)
public class UploadConfig implements WebMvcConfigurer {

    "${app.upload.dir}"
    private String uploadDirectory;

    @id86240433 (@Override)
    public void addResourceHandlers(ResourceHandlerRegistry registry) {

        Path uploadPath = Paths.get(uploadDirectory)
                .toAbsolutePath()
                .normalize();

        registry.addResourceHandler("/uploads/events/**")
                .addResourceLocations(uploadPath.toUri().toString());
    }
