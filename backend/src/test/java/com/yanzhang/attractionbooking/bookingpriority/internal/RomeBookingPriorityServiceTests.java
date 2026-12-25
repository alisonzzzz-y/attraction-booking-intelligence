package com.yanzhang.attractionbooking.bookingpriority.internal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.yanzhang.attractionbooking.bookingpriority.BookingPriority;
import com.yanzhang.attractionbooking.bookingpriority.BookingPriorityAssessment;
import com.yanzhang.attractionbooking.repository.RomeOfficialBookingEvidenceRepository;
import com.yanzhang.attractionbooking.service.BookingPriorityCalculator;
import com.yanzhang.attractionbooking.service.RomeBookingPriorityService;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class RomeBookingPriorityServiceTests {

    private final RomeBookingPriorityService service = new RomeBookingPriorityService(
            new RomeOfficialBookingEvidenceRepository(),
            new BookingPriorityCalculator(
                    Clock.fixed(Instant.parse("2026-08-22T02:00:00Z"), ZoneOffset.UTC)));

    @Test
    void returnsTenRomeAssessmentsInBookingOrder() {
        List<BookingPriorityAssessment> assessments = service.assess(
                LocalDate.of(2026, 9, 10), LocalDate.of(2026, 9, 15));

        assertEquals(10, assessments.size());
        assertEquals(
                List.of(
                        "vatican-museums-sistine-chapel",
                        "colosseum-archaeological-park",
                        "borghese-gallery",
                        "domus-aurea",
                        "castel-sant-angelo",
                        "pantheon",
                        "capitoline-museums",
                        "st-peters-basilica",
                        "baths-of-caracalla",
                        "trevi-fountain"),
                assessments.stream().map(BookingPriorityAssessment::attractionId).toList());
        assertTrue(assessments.stream()
                .allMatch(assessment -> assessment.officialEvidence().sourceUrl().isAbsolute()));
        assertTrue(assessments.stream()
                .allMatch(assessment -> assessment.officialEvidence().bookingUrl().isAbsolute()));
    }

    @Test
    void recordsASeparateCheckDateForEveryAttraction() {
        Map<String, LocalDate> checkedOn = evidenceById(BookingPriorityAssessment::officialEvidence)
                .entrySet().stream()
                .collect(Collectors.toMap(Map.Entry::getKey, entry -> entry.getValue().checkedOn()));

        assertEquals(LocalDate.of(2026, 12, 22), checkedOn.get("colosseum-archaeological-park"));
        assertEquals(LocalDate.of(2026, 11, 24), checkedOn.get("borghese-gallery"));
        assertEquals(LocalDate.of(2026, 12, 22), checkedOn.get("domus-aurea"));
        assertEquals(LocalDate.of(2026, 12, 25), checkedOn.get("capitoline-museums"));
        assertEquals(LocalDate.of(2026, 12, 25), checkedOn.get("st-peters-basilica"));
        assertEquals(LocalDate.of(2026, 12, 25), checkedOn.get("baths-of-caracalla"));
        assertEquals(LocalDate.of(2026, 12, 25), checkedOn.get("trevi-fountain"));
        assertEquals(LocalDate.of(2026, 12, 25), checkedOn.get("vatican-museums-sistine-chapel"));
        assertEquals(LocalDate.of(2026, 10, 29), checkedOn.get("pantheon"));
        assertEquals(LocalDate.of(2026, 12, 18), checkedOn.get("castel-sant-angelo"));
    }

    @Test
    void recommendsBookingCastelSantAngeloButKeepsUnprovenTimingUnknown() {
        Map<String, BookingPriority> priorities = evidenceById(BookingPriorityAssessment::priority);

        assertEquals(BookingPriority.BOOK_SOON, priorities.get("castel-sant-angelo"));
        assertEquals(BookingPriority.UNKNOWN, priorities.get("pantheon"));
        assertEquals(BookingPriority.UNKNOWN, priorities.get("vatican-museums-sistine-chapel"));
    }

    @ParameterizedTest(name = "{0} closed on {1}: {2}")
    @CsvSource({
        "vatican-museums-sistine-chapel, 2027-06-20, true",
        "vatican-museums-sistine-chapel, 2027-06-27, false",
        "vatican-museums-sistine-chapel, 2027-06-29, true",
        "vatican-museums-sistine-chapel, 2027-03-28, true",
        "vatican-museums-sistine-chapel, 2027-06-21, false",
        "domus-aurea, 2027-06-04, false",
        "domus-aurea, 2027-06-06, true",
        "domus-aurea, 2027-06-13, false",
        "domus-aurea, 2027-06-14, true",
        "borghese-gallery, 2027-06-21, true",
        "castel-sant-angelo, 2027-06-21, true",
        "baths-of-caracalla, 2027-06-21, true",
        "colosseum-archaeological-park, 2027-01-01, true",
        "colosseum-archaeological-park, 2027-06-21, false",
        "capitoline-museums, 2027-05-01, true",
        "pantheon, 2027-12-25, true",
        "st-peters-basilica, 2027-06-21, false",
        "trevi-fountain, 2027-06-21, false"
    })
    void knowsPlannedClosures(String attractionId, LocalDate date, boolean closed) {
        assertEquals(
                closed,
                evidenceById(BookingPriorityAssessment::officialEvidence)
                        .get(attractionId)
                        .openingDays()
                        .isClosedOn(date));
    }

    private <T> Map<String, T> evidenceById(Function<BookingPriorityAssessment, T> value) {
        return service.assess(LocalDate.of(2027, 6, 1), LocalDate.of(2027, 6, 30)).stream()
                .collect(Collectors.toMap(BookingPriorityAssessment::attractionId, value));
    }

    @Test
    void exposesVerifiedOfficialBookingRoutesForEveryRomeAttraction() {
        Map<String, String> bookingUrls = service.assess(
                        LocalDate.of(2026, 9, 10), LocalDate.of(2026, 9, 15))
                .stream()
                .collect(Collectors.toMap(
                        BookingPriorityAssessment::attractionId,
                        assessment -> assessment.officialEvidence().bookingUrl().toString()));

        assertEquals("https://ticketing.colosseo.it/en", bookingUrls.get("colosseum-archaeological-park"));
        assertEquals("https://portale.museiitaliani.it/b2c/buyTicketless/b3c4c0c6-a7b3-4e0b-a10a-113f5be44d51", bookingUrls.get("borghese-gallery"));
        assertEquals("https://ticketing.colosseo.it/en", bookingUrls.get("domus-aurea"));
        assertEquals("https://museiincomuneroma.vivaticket.it/", bookingUrls.get("capitoline-museums"));
        assertEquals("https://booking.basilicasanpietro.va/en/", bookingUrls.get("st-peters-basilica"));
        assertEquals("https://www.museiitaliani.it/musei/c763f66b-8295-4800-a92d-b96a26659396", bookingUrls.get("baths-of-caracalla"));
        assertEquals("https://fontanaditrevi.vivaticket.it/", bookingUrls.get("trevi-fountain"));
        assertEquals("https://tickets.museivaticani.va/home", bookingUrls.get("vatican-museums-sistine-chapel"));
        assertEquals("https://portale.museiitaliani.it/b2c/buyTicketless/33f77159-0acd-40c4-8524-701f33aae108", bookingUrls.get("pantheon"));
        assertEquals("https://www.museiitaliani.it/musei/8a0b28e3-bbd8-4b9f-9914-d1a994c93746", bookingUrls.get("castel-sant-angelo"));
    }

    @Test
    void rejectsAnEndDateBeforeTheStartDate() {
        assertThrows(
                IllegalArgumentException.class,
                () -> service.assess(
                        LocalDate.of(2026, 9, 15), LocalDate.of(2026, 9, 10)));
    }

    @Test
    void allowsRomeMvpStaysOfThirtyOneDays() {
        List<BookingPriorityAssessment> assessments = service.assess(
                LocalDate.of(2026, 9, 1), LocalDate.of(2026, 10, 1));

        assertEquals(10, assessments.size());
    }

    @Test
    void rejectsRomeMvpStaysLongerThanThirtyOneDays() {
        assertThrows(
                IllegalArgumentException.class,
                () -> service.assess(
                        LocalDate.of(2026, 9, 1), LocalDate.of(2026, 10, 2)));
    }
}
