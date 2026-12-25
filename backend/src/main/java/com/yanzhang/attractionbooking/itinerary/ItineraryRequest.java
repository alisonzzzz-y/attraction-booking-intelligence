package com.yanzhang.attractionbooking.itinerary;

import java.time.LocalDate;
import java.util.List;

/**
 * Messages are the traveller's own words, oldest first. They are used for one request and are not
 * stored.
 */
public record ItineraryRequest(
        LocalDate stayStartDate,
        LocalDate stayEndDate,
        int stopsPerDay,
        List<String> selectedAttractionIds,
        List<String> messages,
        List<ItineraryDay> currentDays) {

    public static final int MAXIMUM_STOPS_PER_DAY = 3;

    public ItineraryRequest {
        if (stopsPerDay < 1 || stopsPerDay > MAXIMUM_STOPS_PER_DAY) {
            throw new IllegalArgumentException("A day can have between 1 and 3 attractions");
        }
        selectedAttractionIds = List.copyOf(selectedAttractionIds);
        messages = List.copyOf(messages);
        currentDays = List.copyOf(currentDays);
    }
}
