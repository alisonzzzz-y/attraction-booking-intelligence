package com.yanzhang.attractionbooking.service;

import com.yanzhang.attractionbooking.aiexplanation.internal.AiExplanationClientException;
import com.yanzhang.attractionbooking.aiexplanation.internal.BookingExplanationModelClient;
import com.yanzhang.attractionbooking.aiexplanation.BookingExplanation;
import com.yanzhang.attractionbooking.aiexplanation.BookingExplanationFact;
import com.yanzhang.attractionbooking.aiexplanation.RomeBookingExplanationQuery;
import com.yanzhang.attractionbooking.bookingpriority.BookingPriorityAssessment;
import com.yanzhang.attractionbooking.bookingpriority.RomeBookingPriorityQuery;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class RomeBookingExplanationService implements RomeBookingExplanationQuery {

    private static final Duration REST_AFTER_FAILURE = Duration.ofMinutes(5);

    static final String BOUNDARY_NOTICE = "This explanation is anchored to checked official booking facts and deterministic priority rules. It does not claim prices, live availability, or a sell-out deadline.";

    private final RomeBookingPriorityQuery bookingPriorityQuery;
    private final TemplateBookingExplanation template;
    private final Optional<BookingExplanationModelClient> modelClient;
    private final Clock clock;
    private final AtomicReference<CachedSummary> cachedSummary = new AtomicReference<>();
    private final AtomicReference<Instant> modelRestsUntil = new AtomicReference<>(Instant.MIN);

    @Autowired
    public RomeBookingExplanationService(
            RomeBookingPriorityQuery bookingPriorityQuery,
            TemplateBookingExplanation template,
            Optional<BookingExplanationModelClient> modelClient) {
        this(bookingPriorityQuery, template, modelClient, Clock.systemUTC());
    }

    public RomeBookingExplanationService(
            RomeBookingPriorityQuery bookingPriorityQuery,
            TemplateBookingExplanation template,
            Optional<BookingExplanationModelClient> modelClient,
            Clock clock) {
        this.bookingPriorityQuery = bookingPriorityQuery;
        this.template = template;
        this.modelClient = modelClient;
        this.clock = clock;
    }

    @Override
    public BookingExplanation explain(LocalDate stayStartDate, LocalDate stayEndDate) {
        BookingExplanationFacts facts = new BookingExplanationFacts(
                "Rome",
                stayStartDate,
                stayEndDate,
                bookingPriorityQuery.assess(stayStartDate, stayEndDate).stream()
                        .map(RomeBookingExplanationService::factFrom)
                        .toList());

        return modelSummary(facts)
                .map(summary -> response(facts, BookingExplanation.Mode.MODEL, summary))
                .orElseGet(() -> response(
                        facts, BookingExplanation.Mode.TEMPLATE_FALLBACK, template.summary(facts)));
    }

    /**
     * The facts are the same for every stay, so one accepted summary serves all visitors. After a
     * failure the model rests for a while, so visitors do not each wait for the same timeout.
     */
    private Optional<String> modelSummary(BookingExplanationFacts facts) {
        CachedSummary cached = cachedSummary.get();
        if (cached != null && cached.facts().equals(facts.facts())) {
            return Optional.of(cached.summary());
        }
        if (modelClient.isEmpty() || clock.instant().isBefore(modelRestsUntil.get())) {
            return Optional.empty();
        }
        try {
            String summary = modelClient.orElseThrow().explain(facts);
            cachedSummary.set(new CachedSummary(facts.facts(), summary));
            return Optional.of(summary);
        } catch (AiExplanationClientException exception) {
            modelRestsUntil.set(clock.instant().plus(REST_AFTER_FAILURE));
            return Optional.empty();
        }
    }

    private record CachedSummary(List<BookingExplanationFact> facts, String summary) {}

    private static BookingExplanation response(
            BookingExplanationFacts facts, BookingExplanation.Mode mode, String summary) {
        return new BookingExplanation(
                facts.city(),
                facts.stayStartDate(),
                facts.stayEndDate(),
                mode,
                summary,
                facts.facts(),
                BOUNDARY_NOTICE);
    }

    private static BookingExplanationFact factFrom(BookingPriorityAssessment assessment) {
        return new BookingExplanationFact(
                assessment.attractionId(),
                assessment.attractionName(),
                assessment.priority().name(),
                assessment.timing().name(),
                assessment.officialEvidence().policy().name(),
                assessment.officialEvidence().factualBasis(),
                assessment.action(),
                assessment.ruleVersion(),
                assessment.officialEvidence().checkedOn());
    }
}
