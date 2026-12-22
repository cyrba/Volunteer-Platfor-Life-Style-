package com.tpu.volunteer.messaging;

import org.apache.kafka.clients.admin.NewTopic;
import org.apache.kafka.common.TopicPartition;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;
import org.springframework.kafka.core.KafkaOperations;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.util.backoff.ExponentialBackOff;

@Configuration
public class KafkaConfig {

    @Bean
    DefaultErrorHandler kafkaErrorHandler(KafkaOperations<Object, Object> operations) {
        var recoverer = new DeadLetterPublishingRecoverer(operations,
                (record, error) -> new TopicPartition(record.topic() + ".dlt", -1));
        var backOff = new ExponentialBackOff(1000, 2);
        backOff.setMaxElapsedTime(30_000);
        var handler = new DefaultErrorHandler(recoverer, backOff);
        handler.addNotRetryableExceptions(
                IllegalArgumentException.class, tools.jackson.core.JacksonException.class);
        return handler;
    }

    @Bean
    NewTopic chatRequests() {
        return TopicBuilder.name("vk.chat.requests").partitions(1).replicas(1).build();
    }

    @Bean
    NewTopic chatResults() {
        return TopicBuilder.name("vk.chat.results").partitions(1).replicas(1).build();
    }

    @Bean
    NewTopic chatRequestsDlt() {
        return TopicBuilder.name("vk.chat.requests.dlt").partitions(1).replicas(1).build();
    }

    @Bean
    NewTopic chatResultsDlt() {
        return TopicBuilder.name("vk.chat.results.dlt").partitions(1).replicas(1).build();
    }
}
