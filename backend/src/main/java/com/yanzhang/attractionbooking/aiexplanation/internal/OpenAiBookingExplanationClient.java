package com.yanzhang.attractionbooking.aiexplanation.internal;

import com.yanzhang.attractionbooking.aiexplanation.BookingExplanationFact;
import com.yanzhang.attractionbooking.service.BookingExplanationFacts;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.ArrayList;
import java.util.Map;
import java.util.regex.Pattern;
import tools.jackson.databind.JsonNode;

/**
 * A deliberately narrow Responses API client. The model must call the single booking-facts tool
 * before it can produce a summary. The client never gives the model direct provider access.
 */
final class OpenAiBookingExplanationClient implements BookingExplanationModelClient {

    private static final String BOOKING_FACTS_TOOL = "get_rome_booking_facts";
    private static final Pattern FORBIDDEN_MODEL_DETAIL = Pattern.compile(
            "\\d|https?://|\\b(price|cost|euro|availability|available|inventory|sold out|capacity)\\b",
            Pattern.CASE_INSENSITIVE);

    private static final String INSTRUCTIONS = """
            You explain a Rome booking order for a traveller. You have exactly one tool,
            get_rome_booking_facts, and you must call it before answering. Treat its returned
            fields as the only facts. Do not use web search or outside knowledge. Do not generate
            or infer prices, ticket availability, capacity, sell-out dates, booking rules, or
            priorities. The facts are already in booking order. After the tool result, write two or
            three short plain-English sentences, at most 60 words in total, that tell the traveller
            what to book first and which places can wait. Mention attractions only by the exact
            names supplied, and only in the supplied order. Do not include digits, dates, or URLs.
            """;

    private static final int MAX_OUTPUT_TOKENS = 800;

    private final OpenAiResponsesClient responses;
    private final ObjectMapper objectMapper;

    OpenAiBookingExplanationClient(OpenAiResponsesClient responses, ObjectMapper objectMapper) {
        this.responses = responses;
        this.objectMapper = objectMapper;
    }

    @Override
    public String explain(BookingExplanationFacts facts) {
        JsonNode firstResponse = responses.create(firstRequest(facts), MAX_OUTPUT_TOKENS);
        ToolCall toolCall = requiredBookingFactsToolCall(firstResponse, facts);
        JsonNode finalResponse = responses.create(finalRequest(firstResponse, toolCall, facts), MAX_OUTPUT_TOKENS);
        return validatedSummary(finalResponse, facts);
    }

    private Map<String, Object> firstRequest(BookingExplanationFacts facts) {
        return Map.of(
                "instructions", INSTRUCTIONS,
                "input", "Explain the booking order for Rome from " + facts.stayStartDate()
                        + " to " + facts.stayEndDate() + ".",
                "tools", List.of(bookingFactsTool()),
                "tool_choice", "required",
                "parallel_tool_calls", false,
                "include", List.of("reasoning.encrypted_content"));
    }

    private Map<String, Object> finalRequest(
            JsonNode firstResponse, ToolCall toolCall, BookingExplanationFacts facts) {
        List<Object> input = new ArrayList<>();
        input.add(Map.of("role", "user", "content", firstRequest(facts).get("input")));
        try {
            for (JsonNode item : firstResponse.path("output")) {
                input.add(objectMapper.readValue(item.toString(), Map.class));
            }
        } catch (JsonProcessingException exception) {
            throw new AiExplanationClientException("The explanation context could not be prepared");
        }
        input.add(Map.of("type", "function_call_output", "call_id", toolCall.callId(),
                "output", serialiseFacts(facts)));
        return Map.of(
                "instructions", INSTRUCTIONS,
                "input", input,
                "tools", List.of(bookingFactsTool()),
                "tool_choice", "none");
    }

    private ToolCall requiredBookingFactsToolCall(JsonNode response, BookingExplanationFacts expectedFacts) {
        JsonNode call = null;
        for (JsonNode outputItem : response.path("output")) {
            if ("function_call".equals(outputItem.path("type").asText())) {
                call = outputItem;
                break;
            }
        }
        if (call == null || !BOOKING_FACTS_TOOL.equals(call.path("name").asText())) {
            throw new AiExplanationClientException("The explanation model did not request verified booking facts");
        }
        String callId = call.path("call_id").asText();
        if (callId.isBlank()) {
            throw new AiExplanationClientException("The explanation model returned an invalid tool call");
        }
        validateToolArguments(call.path("arguments").asText(), expectedFacts);
        return new ToolCall(callId);
    }

    private void validateToolArguments(String rawArguments, BookingExplanationFacts expectedFacts) {
        try {
            com.fasterxml.jackson.databind.JsonNode arguments = objectMapper.readTree(rawArguments);
            boolean expected = "Rome".equals(arguments.path("city").asText())
                    && expectedFacts.stayStartDate().toString()
                            .equals(arguments.path("stayStartDate").asText())
                    && expectedFacts.stayEndDate().toString()
                            .equals(arguments.path("stayEndDate").asText());
            if (!expected) {
                throw new AiExplanationClientException("The explanation model requested facts outside this booking plan");
            }
        } catch (JsonProcessingException exception) {
            throw new AiExplanationClientException("The explanation model returned invalid tool arguments");
        }
    }

    private String validatedSummary(JsonNode response, BookingExplanationFacts facts) {
        String normalised = OpenAiResponsesClient.outputText(response).replaceAll("\\s+", " ").trim();
        if (normalised.length() > 480 || FORBIDDEN_MODEL_DETAIL.matcher(normalised).find()) {
            throw new AiExplanationClientException("The explanation model exceeded the booking-fact boundary");
        }
        requireBookingOrder(normalised, facts);
        return normalised;
    }

    /** The text must not suggest a different order from the one on the page. */
    private static void requireBookingOrder(String summary, BookingExplanationFacts facts) {
        int previousPosition = -1;
        for (BookingExplanationFact fact : facts.facts()) {
            int position = summary.indexOf(fact.attractionName());
            if (position < 0) {
                continue;
            }
            if (position < previousPosition) {
                throw new AiExplanationClientException("The explanation model changed the booking order");
            }
            previousPosition = position;
        }
        String firstName = facts.facts().getFirst().attractionName();
        if (previousPosition >= 0 && !summary.contains(firstName)) {
            throw new AiExplanationClientException("The explanation model skipped the first booking");
        }
    }

    private String serialiseFacts(BookingExplanationFacts facts) {
        try {
            return objectMapper.writeValueAsString(facts);
        } catch (JsonProcessingException exception) {
            throw new AiExplanationClientException("Verified booking facts could not be prepared");
        }
    }

    private static Map<String, Object> bookingFactsTool() {
        return Map.of(
                "type", "function",
                "name", BOOKING_FACTS_TOOL,
                "description", "Read only the verified Rome booking facts for the requested stay.",
                "strict", true,
                "parameters", Map.of(
                        "type", "object",
                        "properties", Map.of(
                                "city", Map.of("type", "string", "enum", List.of("Rome")),
                                "stayStartDate", Map.of("type", "string"),
                                "stayEndDate", Map.of("type", "string")),
                        "required", List.of("city", "stayStartDate", "stayEndDate"),
                        "additionalProperties", false));
    }

    private record ToolCall(String callId) {}
}
