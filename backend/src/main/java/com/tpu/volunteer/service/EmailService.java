package com.tpu.volunteer.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private final JavaMailSender javaMailSender;
    private final String mailUsername;

    public EmailService(
            JavaMailSender javaMailSender,
            @Value("${spring.mail.username}") String mailUsername
    ) {
        this.javaMailSender = javaMailSender;
        this.mailUsername = mailUsername;
    }

    public void sendEmail(String to, String subject, String text) {
        SimpleMailMessage message = new SimpleMailMessage();

        message.setFrom(mailUsername);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(text);

        javaMailSender.send(message);
    }

}