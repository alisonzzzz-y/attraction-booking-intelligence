package com.yanzhang.attractionbooking.aiexplanation.internal;

import java.net.http.HttpClient;
import java.util.Map;
import java.util.stream.StreamSupport;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import tools.jackson.databind.JsonNode;

/**
 * The only place that calls the model provider. Every request is counted against the monthly limit
 * before it is sent, and the provider is asked not to store it.
 */
public final class OpenAiResponsesClient {

    // English text averages about four characters per token. Two is a deliberately high estimate.
    private static final int CHARACTERS_PER_TOKEN = 2;

    private final RestClient restClient;
    private final String model;
    private final AiUsageBudget budget;

    OpenAiResponsesClient(RestClient.Builder builder, AiExplanationProperties properties, AiUsageBudget budget) {
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(properties.responseTimeout()).build());
        requestFactory.setReadTimeout(properties.responseTimeout());
        this.restClient = builder.baseUrl(properties.baseUrl().toString())
                .requestFactory(requestFactory)
                .defaultHeaders(headers -> headers.setBearerAuth(properties.requiredApiKey()))
                .build();
        this.model = properties.model();
        this.budget = budget;
    }

    public JsonNode create(Map<String, Object> request, int maxOutputTokens) {
        Map<String, Object> body = new java.util.HashMap<>(request);
        body.put("model", model);
        body.put("max_output_tokens", maxOutputTokens);
        body.put("reasoning", Map.of("effort", "low"));
        body.put("store", false);

        long reserved = body.toString().length() / CHARACTERS_PER_TOKEN + maxOutputTokens;
        if (!budget.reserve(reserved)) {
            throw new AiExplanationClientException("The monthly model limit has been reached");
        }
        JsonNode response = send(body);
        long used = response.path("usage").path("total_tokens").asLong(0);
        if (used > 0) {
            budget.settle(reserved, used);
        }
        return response;
    }

    private JsonNode send(Map<String, Object> body) {
        try {
            JsonNode response = restClient.post()
                    .uri("/responses")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);
            if (response == null) {
                throw new AiExplanationClientException("The explanation model returned an empty response");
            }
            return response;
        } catch (RestClientResponseException | ResourceAccessException exception) {
            throw new AiExplanationClientException("The explanation model is temporarily unavailable");
        } catch (RestClientException exception) {
            throw new AiExplanationClientException("The explanation model returned an invalid response");
        }
    }

    public static String outputText(JsonNode response) {
        return response.path("output").findValues("content").stream()
                .flatMap(content -> StreamSupport.stream(content.spliterator(), false))
                .filter(item -> "output_text".equals(item.path("type").asText()))
                .map(item -> item.path("text").asText())
                .filter(value -> !value.isBlank())
                .findFirst()
                .orElseThrow(() -> new AiExplanationClientException("The explanation model returned no text"));
    }
}
