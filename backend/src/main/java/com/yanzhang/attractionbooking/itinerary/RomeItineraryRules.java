package com.yanzhang.attractionbooking.itinerary;

import com.yanzhang.attractionbooking.bookingpriority.BookingPriorityAssessment;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Builds and checks day plans from the official catalogue. Drafts from the model must pass the same
 * check as any other draft.
 */
public final class RomeItineraryRules {

    private final Map<String, BookingPriorityAssessment> catalogue;
    private final List<LocalDate> stayDates;
    private final int stopsPerDay;

    /** The catalogue must be in booking order. */
    public RomeItineraryRules(
            List<BookingPriorityAssessment> catalogue, LocalDate startDate, LocalDate endDate, int stopsPerDay) {
        this.catalogue = catalogue.stream()
                .collect(Collectors.toMap(
                        BookingPriorityAssessment::attractionId,
                        Function.identity(),
                        (first, second) -> first,
                        LinkedHashMap::new));
        this.stayDates = startDate.datesUntil(endDate.plusDays(1)).toList();
        this.stopsPerDay = stopsPerDay;
    }

    public List<LocalDate> openDates(String attractionId) {
        var openingDays = catalogue.get(attractionId).officialEvidence().openingDays();
        return stayDates.stream().filter(date -> !openingDays.isClosedOn(date)).toList();
    }

    /** Uses the selected attractions, or the whole catalogue when nothing is selected. */
    public List<String> candidates(List<String> selectedAttractionIds) {
        Set<String> selected = new HashSet<>(selectedAttractionIds);
        List<String> known = catalogue.keySet().stream().filter(selected::contains).toList();
        return known.isEmpty() ? List.copyOf(catalogue.keySet()) : known;
    }

    public List<ItineraryDay> draft(List<String> candidates) {
        Map<LocalDate, List<String>> plan = new TreeMap<>();
        stayDates.forEach(date -> plan.put(date, new ArrayList<>()));

        // Earlier booking targets get the available places. Among those, attractions with the
        // fewest open days choose first.
        List<String> open = candidates.stream().filter(id -> !openDates(id).isEmpty()).toList();
        int capacity = Math.min(open.size(), stayDates.size() * stopsPerDay);
        open.subList(0, capacity).stream()
                .sorted(Comparator.comparingInt(id -> openDates(id).size()))
                .forEach(id -> place(plan, id));
        open.subList(capacity, open.size()).forEach(id -> place(plan, id));
        return toDays(plan);
    }

    private void place(Map<LocalDate, List<String>> plan, String attractionId) {
        RomeArea area = RomeArea.of(attractionId);
        openDates(attractionId).stream()
                .filter(date -> plan.get(date).size() < stopsPerDay)
                .min(Comparator.comparing((LocalDate date) ->
                                plan.get(date).stream().noneMatch(id -> RomeArea.of(id) == area))
                        .thenComparing(date -> plan.get(date).size())
                        .thenComparing(Comparator.naturalOrder()))
                .ifPresent(date -> plan.get(date).add(attractionId));
    }

    /** Returns the normalised plan, or empty when any rule is broken. */
    public Optional<List<ItineraryDay>> checked(List<ItineraryDay> days) {
        Map<LocalDate, List<String>> plan = new TreeMap<>();
        Set<String> used = new HashSet<>();
        for (ItineraryDay day : days) {
            if (!stayDates.contains(day.date())
                    || day.attractionIds().size() > stopsPerDay
                    || plan.put(day.date(), new ArrayList<>(day.attractionIds())) != null) {
                return Optional.empty();
            }
            for (String id : day.attractionIds()) {
                if (!catalogue.containsKey(id) || !used.add(id) || !openDates(id).contains(day.date())) {
                    return Optional.empty();
                }
            }
        }
        return used.isEmpty() ? Optional.empty() : Optional.of(toDays(plan));
    }

    private List<ItineraryDay> toDays(Map<LocalDate, List<String>> plan) {
        List<String> bookingOrder = List.copyOf(catalogue.keySet());
        return plan.entrySet().stream()
                .filter(entry -> !entry.getValue().isEmpty())
                .map(entry -> new ItineraryDay(
                        entry.getKey(),
                        entry.getValue().stream()
                                .sorted(Comparator.comparingInt(bookingOrder::indexOf))
                                .toList()))
                .toList();
    }

    public List<ItineraryDraft.LeftOut> leftOut(
            List<String> candidates, List<ItineraryDay> days, ItineraryDraft.Source source) {
        Set<String> placed =
                days.stream().flatMap(day -> day.attractionIds().stream()).collect(Collectors.toSet());
        return candidates.stream()
                .filter(id -> !placed.contains(id))
                .map(id -> new ItineraryDraft.LeftOut(id, leftOutReason(id, source)))
                .toList();
    }

    private ItineraryDraft.LeftOutReason leftOutReason(String attractionId, ItineraryDraft.Source source) {
        if (openDates(attractionId).isEmpty()) {
            return ItineraryDraft.LeftOutReason.CLOSED_DURING_STAY;
        }
        return source == ItineraryDraft.Source.MODEL
                ? ItineraryDraft.LeftOutReason.NOT_CHOSEN
                : ItineraryDraft.LeftOutReason.NO_SPACE;
    }
}
