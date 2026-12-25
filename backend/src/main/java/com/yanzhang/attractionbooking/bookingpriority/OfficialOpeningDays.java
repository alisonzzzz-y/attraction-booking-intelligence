package com.yanzhang.attractionbooking.bookingpriority;

import java.net.URI;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.MonthDay;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Objects;
import java.util.Set;

/**
 * Regular opening days published by the operator.
 *
 * <p>This covers planned closures only. Strikes, works and special openings must still be checked
 * on the official site.
 */
public record OfficialOpeningDays(
        String summary,
        Set<DayOfWeek> closedWeekdays,
        SundayRule sundayRule,
        Set<MonthDay> closedEveryYear,
        Set<LocalDate> closedDates,
        URI sourceUrl,
        LocalDate checkedOn) {

    public enum SundayRule {
        SAME_AS_OTHER_WEEKS,
        CLOSED_ON_FIRST_SUNDAY,
        OPEN_ONLY_ON_LAST_SUNDAY
    }

    public OfficialOpeningDays {
        if (summary == null || summary.isBlank()) {
            throw new IllegalArgumentException("An opening-days summary is required");
        }
        closedWeekdays = Set.copyOf(closedWeekdays);
        Objects.requireNonNull(sundayRule, "A Sunday rule is required");
        closedEveryYear = Set.copyOf(closedEveryYear);
        closedDates = Set.copyOf(closedDates);
        Objects.requireNonNull(sourceUrl, "An opening-days source URL is required");
        Objects.requireNonNull(checkedOn, "An opening-days check date is required");
    }

    public boolean isClosedOn(LocalDate date) {
        if (closedDates.contains(date) || closedEveryYear.contains(MonthDay.from(date))) {
            return true;
        }
        if (date.getDayOfWeek() == DayOfWeek.SUNDAY) {
            if (sundayRule == SundayRule.OPEN_ONLY_ON_LAST_SUNDAY) {
                return !date.equals(date.with(TemporalAdjusters.lastInMonth(DayOfWeek.SUNDAY)));
            }
            if (sundayRule == SundayRule.CLOSED_ON_FIRST_SUNDAY
                    && date.equals(date.with(TemporalAdjusters.firstInMonth(DayOfWeek.SUNDAY)))) {
                return true;
            }
        }
        return closedWeekdays.contains(date.getDayOfWeek());
    }

    public List<LocalDate> closedDatesBetween(LocalDate startDate, LocalDate endDate) {
        return startDate.datesUntil(endDate.plusDays(1)).filter(this::isClosedOn).toList();
    }
}
