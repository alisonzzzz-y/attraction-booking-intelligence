package com.yanzhang.attractionbooking.aiexplanation.internal;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

@Configuration
@EnableConfigurationProperties(AiExplanationProperties.class)
class AiExplanationConfiguration {

    @Bean
    ObjectMapper aiObjectMapper() {
        return new ObjectMapper().findAndRegisterModules();
    }

    @Bean
    @ConditionalOnProperty(prefix = "ai-explanation", name = "enabled", havingValue = "true")
    OpenAiResponsesClient openAiResponsesClient(
            RestClient.Builder restClientBuilder, AiExplanationProperties properties, AiUsageBudget budget) {
        return new OpenAiResponsesClient(restClientBuilder, properties, budget);
    }

    @Bean
    @ConditionalOnProperty(prefix = "ai-explanation", name = "enabled", havingValue = "true")
    BookingExplanationModelClient bookingExplanationModelClient(
            OpenAiResponsesClient responses, ObjectMapper objectMapper) {
        return new OpenAiBookingExplanationClient(responses, objectMapper);
    }
}
