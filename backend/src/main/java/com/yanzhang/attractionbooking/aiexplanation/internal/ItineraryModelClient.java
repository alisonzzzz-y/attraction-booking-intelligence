package com.yanzhang.attractionbooking.aiexplanation.internal;

import com.yanzhang.attractionbooking.itinerary.ItineraryDay;
import com.yanzhang.attractionbooking.itinerary.ItineraryDraft;
import java.time.LocalDate;
import java.util.List;

/** Proposes a day plan. The caller must check every proposal before showing it. */
public interface ItineraryModelClient {

    Proposal propose(ItineraryFacts facts, List<String> messages);

    record ItineraryFacts(
            List<LocalDate> stayDates,
            int maximumStopsPerDay,
            List<AttractionFacts> attractions,
            List<String> selectedAttractionIds,
            List<ItineraryDay> currentPlan) {}

    record AttractionFacts(
            String attractionId, String name, String area, String overview, List<LocalDate> openDates) {}

    /** There is deliberately no free text here, so the model cannot state a price or a new place. */
    record Proposal(List<ItineraryDay> days, ItineraryDraft.UnsupportedRequest unsupportedRequest) {}
}
