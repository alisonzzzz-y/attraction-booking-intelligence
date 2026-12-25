package com.yanzhang.attractionbooking.bookingpriority;

import java.util.Comparator;
import java.util.Map;
import java.util.OptionalInt;

/**
 * How many days before a visit this product suggests booking.
 *
 * <p>These are product planning estimates, not official deadlines or sell-out forecasts. The
 * Colosseum is the one exception: its official ticket window opens 30 days before the visit. See
 * docs/booking-target-dates.md.
 */
public final class BookingPlanningTargets {

    private static final int DEFAULT_LEAD_DAYS = 14;

    private static final Map<String, Integer> LEAD_DAYS = Map.of(
            "vatican-museums-sistine-chapel", 60,
            "colosseum-archaeological-park", 30,
            "borghese-gallery", 30,
            "domus-aurea", 14,
            "pantheon", 7,
            "castel-sant-angelo", 7,
            "capitoline-museums", 3);

    /**
     * The order shown on the results page: earliest booking target first, walk-in places last.
     * The sort is stable, so the remaining ties keep the catalogue order.
     */
    public static final Comparator<BookingPriorityAssessment> BOOKING_ORDER = Comparator
            .comparing((BookingPriorityAssessment assessment) -> canWait(assessment))
            .thenComparing(assessment -> -leadDays(assessment).orElse(0))
            .thenComparing(assessment -> canWait(assessment) ? 0 : tieRank(assessment.priority()));

    private BookingPlanningTargets() {}

    /** Empty when an ordinary visit does not need advance booking. */
    public static OptionalInt leadDays(BookingPriorityAssessment assessment) {
        return canWait(assessment)
                ? OptionalInt.empty()
                : OptionalInt.of(LEAD_DAYS.getOrDefault(assessment.attractionId(), DEFAULT_LEAD_DAYS));
    }

    private static boolean canWait(BookingPriorityAssessment assessment) {
        return assessment.priority() == BookingPriority.CAN_WAIT;
    }

    private static int tieRank(BookingPriority priority) {
        return switch (priority) {
            case BOOK_FIRST -> 0;
            case BOOK_SOON -> 1;
            case UNKNOWN -> 2;
            case CAN_WAIT -> 3;
        };
    }
}
