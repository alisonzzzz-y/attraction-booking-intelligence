package com.yanzhang.attractionbooking.itinerary;

import java.util.List;

/** A suggestion only. Creating a draft never saves or changes a trip. */
public record ItineraryDraft(
        Source source,
        ChatStatus chatStatus,
        boolean chatAvailable,
        UnsupportedRequest unsupportedRequest,
        List<ItineraryDay> days,
        List<LeftOut> leftOut) {

    public enum Source {
        RULES,
        MODEL
    }

    public enum ChatStatus {
        NOT_REQUESTED,
        ANSWERED,
        UNAVAILABLE
    }

    /** What the traveller asked for that a draft cannot answer. The page writes the reply itself. */
    public enum UnsupportedRequest {
        NONE,
        PRICE_OR_AVAILABILITY,
        OUTSIDE_CATALOGUE,
        BOOKING_OR_SAVING,
        OTHER
    }

    public enum LeftOutReason {
        CLOSED_DURING_STAY,
        NO_SPACE,
        NOT_CHOSEN
    }

    public record LeftOut(String attractionId, LeftOutReason reason) {}

    public ItineraryDraft {
        days = List.copyOf(days);
        leftOut = List.copyOf(leftOut);
    }
}
