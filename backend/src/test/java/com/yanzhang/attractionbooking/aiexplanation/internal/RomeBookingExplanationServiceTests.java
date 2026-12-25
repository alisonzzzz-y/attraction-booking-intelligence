package com.yanzhang.attractionbooking.aiexplanation.internal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.yanzhang.attractionbooking.aiexplanation.BookingExplanation;
import com.yanzhang.attractionbooking.bookingpriority.BookingConfidence;
import com.yanzhang.attractionbooking.bookingpriority.BookingPriority;
import com.yanzhang.attractionbooking.bookingpriority.BookingPriorityAssessment;
import com.yanzhang.attractionbooking.bookingpriority.BookingTiming;
import com.yanzhang.attractionbooking.bookingpriority.OfficialAttractionDetails;
import com.yanzhang.attractionbooking.bookingpriority.OfficialBookingEvidence;
import com.yanzhang.attractionbooking.bookingpriority.OfficialBookingPolicy;
import com.yanzhang.attractionbooking.bookingpriority.OfficialOpeningDays;
import com.yanzhang.attractionbooking.bookingpriority.RomeBookingPriorityQuery;
import com.yanzhang.attractionbooking.repository.RomeOfficialBookingEvidenceRepository;
import com.yanzhang.attractionbooking.service.BookingPriorityCalculator;
import com.yanzhang.attractionbooking.service.RomeBookingExplanationService;
import com.yanzhang.attractionbooking.service.RomeBookingPriorityService;
import com.yanzhang.attractionbooking.service.TemplateBookingExplanation;
import java.net.URI;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class RomeBookingExplanationServiceTests {

    @Test
    void returnsOnlyDeterministicFactsWhenNoModelIsConfigured() {
        RomeBookingPriorityQuery factsTool = (startDate, endDate) -> List.of(assessment());
        RomeBookingExplanationService service = new RomeBookingExplanationService(
                factsTool, new TemplateBookingExplanation(), Optional.empty());

        BookingExplanation explanation = service.explain(
                LocalDate.of(2026, 9, 10), LocalDate.of(2026, 9, 12));

        assertEquals(BookingExplanation.Mode.TEMPLATE_FALLBACK, explanation.mode());
        assertEquals(1, explanation.facts().size());
        assertEquals("colosseum", explanation.facts().getFirst().attractionId());
        assertEquals("TIMED_RESERVATION_REQUIRED", explanation.facts().getFirst().officialPolicy());
        assertTrue(explanation.boundaryNotice().contains("does not claim prices"));
    }

    @Test
    void returnsAModelSummaryOnlyAfterTheClientAcceptsIt() {
        RomeBookingPriorityQuery factsTool = (startDate, endDate) -> List.of(assessment());
        BookingExplanationModelClient modelClient =
                facts -> "This order follows the checked official booking facts.";
        RomeBookingExplanationService service = new RomeBookingExplanationService(
                factsTool, new TemplateBookingExplanation(), Optional.of(modelClient));

        BookingExplanation explanation = service.explain(
                LocalDate.of(2026, 9, 10), LocalDate.of(2026, 9, 12));

        assertEquals(BookingExplanation.Mode.MODEL, explanation.mode());
        assertEquals("This order follows the checked official booking facts.", explanation.summary());
        assertEquals("colosseum", explanation.facts().getFirst().attractionId());
    }

    @Test
    void fallsBackWithoutLosingFactsWhenTheModelClientRejectsAnAnswer() {
        RomeBookingPriorityQuery factsTool = (startDate, endDate) -> List.of(assessment());
        BookingExplanationModelClient modelClient = facts -> {
            throw new AiExplanationClientException("The model invented unsupported detail");
        };
        RomeBookingExplanationService service = new RomeBookingExplanationService(
                factsTool, new TemplateBookingExplanation(), Optional.of(modelClient));

        BookingExplanation explanation = service.explain(
                LocalDate.of(2026, 9, 10), LocalDate.of(2026, 9, 12));

        assertEquals(BookingExplanation.Mode.TEMPLATE_FALLBACK, explanation.mode());
        assertEquals("Start with Colosseum, which has the earliest booking target.", explanation.summary());
        assertEquals(1, explanation.facts().size());
        assertEquals("TIMED_RESERVATION_REQUIRED", explanation.facts().getFirst().officialPolicy());
    }

    @Test
    void asksTheModelOnceForTheSameFactsAndRestsAfterAFailure() {
        AtomicInteger calls = new AtomicInteger();
        MutableClock clock = new MutableClock(Instant.parse("2026-12-25T10:00:00Z"));
        BookingExplanationModelClient modelClient = facts -> {
            if (calls.incrementAndGet() == 1) {
                throw new AiExplanationClientException("temporary failure");
            }
            return "Start with Colosseum.";
        };
        RomeBookingExplanationService service = new RomeBookingExplanationService(
                (startDate, endDate) -> List.of(assessment()),
                new TemplateBookingExplanation(),
                Optional.of(modelClient),
                clock);

        assertEquals(BookingExplanation.Mode.TEMPLATE_FALLBACK, explain(service, 10).mode());
        assertEquals(BookingExplanation.Mode.TEMPLATE_FALLBACK, explain(service, 11).mode());
        assertEquals(1, calls.get());

        clock.now = clock.now.plusSeconds(301);
        assertEquals(BookingExplanation.Mode.MODEL, explain(service, 12).mode());
        assertEquals(BookingExplanation.Mode.MODEL, explain(service, 13).mode());
        assertEquals(2, calls.get());
    }

    @Test
    void describesTheRealCatalogueInTheSameOrderAsTheResultsPage() {
        RomeBookingExplanationService service = new RomeBookingExplanationService(
                new RomeBookingPriorityService(
                        new RomeOfficialBookingEvidenceRepository(), new BookingPriorityCalculator()),
                new TemplateBookingExplanation(),
                Optional.empty());

        assertEquals(
                "Start with Vatican Museums and Sistine Chapel, which has the earliest booking target."
                        + " Then book Colosseum, Roman Forum and Palatine Hill, followed by Borghese Gallery."
                        + " Leave St. Peter's Basilica, Baths of Caracalla and Trevi Fountain until last,"
                        + " because an ordinary visit does not need advance booking.",
                explain(service, 10).summary());
    }

    private static BookingExplanation explain(RomeBookingExplanationService service, int day) {
        return service.explain(LocalDate.of(2026, 9, day), LocalDate.of(2026, 9, 15));
    }

    private static final class MutableClock extends Clock {
        private Instant now;

        private MutableClock(Instant now) {
            this.now = now;
        }

        @Override
        public Instant instant() {
            return now;
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }
    }

    @Test
    void rejectsAnEmptyFactPackageInsteadOfAskingTheModelToGuess() {
        RomeBookingPriorityQuery emptyFactsTool = (startDate, endDate) -> List.of();
        RomeBookingExplanationService service = new RomeBookingExplanationService(
                emptyFactsTool, new TemplateBookingExplanation(), Optional.empty());

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> service.explain(LocalDate.of(2026, 9, 10), LocalDate.of(2026, 9, 12)));

        assertEquals("At least one booking fact is required", exception.getMessage());
    }

    private static BookingPriorityAssessment assessment() {
        OfficialAttractionDetails details = new OfficialAttractionDetails(
                "Ancient amphitheatre.",
                "Standard ticket",
                List.of("Timed entry"),
                "Recommended starting point",
                "Timed entry is required.");
        OfficialBookingEvidence evidence = new OfficialBookingEvidence(
                "colosseum",
                "Colosseum",
                OfficialBookingPolicy.TIMED_RESERVATION_REQUIRED,
                "The official operator requires a timed reservation.",
                details,
                new OfficialOpeningDays(
                        "Open every day.",
                        Set.of(),
                        OfficialOpeningDays.SundayRule.SAME_AS_OTHER_WEEKS,
                        Set.of(),
                        Set.of(),
                        URI.create("https://example.test/hours"),
                        LocalDate.of(2026, 8, 25)),
                URI.create("https://example.test/source"),
                URI.create("https://example.test/book"),
                LocalDate.of(2026, 8, 25));
        return new BookingPriorityAssessment(
                "colosseum",
                "Colosseum",
                BookingPriority.BOOK_FIRST,
                BookingConfidence.HIGH,
                BookingTiming.AS_SOON_AS_VISIT_DATE_IS_FIXED,
                "Secure the timed reservation first.",
                "A timed reservation is required.",
                evidence,
                "rome-v1",
                Instant.parse("2026-08-25T10:00:00Z"));
    }
}
