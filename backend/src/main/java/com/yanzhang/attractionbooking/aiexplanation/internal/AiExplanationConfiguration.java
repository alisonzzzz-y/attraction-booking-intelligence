package com.yanzhang.attractionbooking.aiexplanation.internal;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Condition;
import org.springframework.context.annotation.ConditionContext;
import org.springframework.context.annotation.Conditional;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.type.AnnotatedTypeMetadata;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;

@Configuration
@EnableConfigurationProperties(AiExplanationProperties.class)
class AiExplanationConfiguration {

    @Bean
    ObjectMapper aiObjectMapper() {
        return new ObjectMapper().findAndRegisterModules();
    }

    @Bean
    @Conditional(ModelConfigured.class)
    OpenAiResponsesClient openAiResponsesClient(
            RestClient.Builder restClientBuilder, AiExplanationProperties properties, AiUsageBudget budget) {
        return new OpenAiResponsesClient(restClientBuilder, properties, budget);
    }

    @Bean
    @Conditional(ModelConfigured.class)
    BookingExplanationModelClient bookingExplanationModelClient(
            OpenAiResponsesClient responses, ObjectMapper objectMapper) {
        return new OpenAiBookingExplanationClient(responses, objectMapper);
    }

    @Bean
    @Conditional(ModelConfigured.class)
    ItineraryModelClient itineraryModelClient(OpenAiResponsesClient responses, ObjectMapper objectMapper) {
        return new OpenAiItineraryClient(responses, objectMapper);
    }

    /** A missing key falls back to the rules instead of stopping the whole backend. */
    static final class ModelConfigured implements Condition {

        @Override
        public boolean matches(ConditionContext context, AnnotatedTypeMetadata metadata) {
            var environment = context.getEnvironment();
            return environment.getProperty("ai-explanation.enabled", Boolean.class, false)
                    && StringUtils.hasText(environment.getProperty("ai-explanation.api-key"));
        }
    }
}
