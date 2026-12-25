package com.yanzhang.attractionbooking.itinerary;

import java.time.LocalDate;
import java.util.List;

public record ItineraryDay(LocalDate date, List<String> attractionIds) {

    public ItineraryDay {
        attractionIds = List.copyOf(attractionIds);
    }
}
