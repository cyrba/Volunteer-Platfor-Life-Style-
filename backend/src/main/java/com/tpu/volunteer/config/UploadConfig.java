
package com.tpu.volunteer.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class UploadConfig implements WebMvcConfigurer {

    @Value("${app.upload.dir}")
    private String uploadDirectory;

    @Value("${app.upload.profile-dir}")
    private String profileDirectory;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {

        Path eventsPath = Paths.get(uploadDirectory)
                .toAbsolutePath()
                .normalize();

        Path profilesPath = Paths.get(profileDirectory)
                .toAbsolutePath()
                .normalize();

        registry.addResourceHandler("/uploads/events/**")
                .addResourceLocations(eventsPath.toUri().toString());

        registry.addResourceHandler("/uploads/profiles/**")
                .addResourceLocations(profilesPath.toUri().toString());
    }
}

