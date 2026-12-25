package com.yanzhang.attractionbooking.aiexplanation.internal;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.web.client.RestClient;

class AiExplanationConfigurationTests {

    private final ApplicationContextRunner context = new ApplicationContextRunner()
            .withUserConfiguration(AiExplanationConfiguration.class)
            .withBean(RestClient.Builder.class, RestClient::builder)
            .withBean(AiUsageBudget.class, () -> new AiUsageBudget() {
                @Override
                public boolean reserve(long tokens) {
                    return false;
                }

                @Override
                public void settle(long reservedTokens, long usedTokens) {}
            })
            .withPropertyValues(
                    "ai-explanation.base-url=http://localhost:1/v1",
                    "ai-explanation.model=gpt-5.6",
                    "ai-explanation.response-timeout=1s");

    @Test
    void startsWithoutAModelWhenTheKeyIsMissing() {
        context.withPropertyValues("ai-explanation.enabled=true", "ai-explanation.api-key=")
                .run(started -> assertThat(started)
                        .hasNotFailed()
                        .doesNotHaveBean(BookingExplanationModelClient.class)
                        .doesNotHaveBean(ItineraryModelClient.class));
    }

    @Test
    void createsBothModelClientsWhenConfigured() {
        context.withPropertyValues("ai-explanation.enabled=true", "ai-explanation.api-key=test-server-key")
                .run(started -> assertThat(started)
                        .hasSingleBean(BookingExplanationModelClient.class)
                        .hasSingleBean(ItineraryModelClient.class));
    }
}
