package com.yanzhang.attractionbooking.repository;

import com.yanzhang.attractionbooking.bookingpriority.OfficialBookingEvidence;
import com.yanzhang.attractionbooking.bookingpriority.OfficialBookingPolicy;
import com.yanzhang.attractionbooking.bookingpriority.OfficialAttractionDetails;
import com.yanzhang.attractionbooking.bookingpriority.OfficialOpeningDays;
import com.yanzhang.attractionbooking.bookingpriority.OfficialOpeningDays.SundayRule;
import java.net.URI;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.MonthDay;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Repository;

@Repository
public class RomeOfficialBookingEvidenceRepository {

    // Each date is when the text of that source was last read. Some operator sites could not be
    // reached directly, so their date is the date of the archived copy that was read instead.
    // See docs/rome-official-vs-viator-audit.md.
    private static final LocalDate CHECKED_LIVE = LocalDate.of(2026, 12, 25);

    private static final MonthDay NEW_YEAR = MonthDay.of(1, 1);
    private static final MonthDay CHRISTMAS = MonthDay.of(12, 25);

    // The museums publish a dated calendar. Fixed feast days repeat every year; the dated entries
    // cover Easter 2027 and the bridge days around 15 August 2027.
    private static final OfficialOpeningDays VATICAN_OPENING_DAYS = openingDays(
            "Open Monday to Saturday, and on the last Sunday of most months. Closed on other Sundays and on Vatican holidays.",
            Set.of(DayOfWeek.SUNDAY),
            SundayRule.OPEN_ONLY_ON_LAST_SUNDAY,
            Set.of(
                    NEW_YEAR,
                    MonthDay.of(1, 6),
                    MonthDay.of(2, 11),
                    MonthDay.of(3, 19),
                    MonthDay.of(5, 1),
                    MonthDay.of(6, 29),
                    MonthDay.of(11, 1),
                    MonthDay.of(12, 8),
                    CHRISTMAS,
                    MonthDay.of(12, 26)),
            Set.of(
                    LocalDate.of(2027, 3, 28),
                    LocalDate.of(2027, 3, 29),
                    LocalDate.of(2027, 8, 14),
                    LocalDate.of(2027, 8, 16)),
            "https://www.museivaticani.va/content/museivaticani/en/info/orari-musei-vaticani.html",
            CHECKED_LIVE);

    private static final List<OfficialBookingEvidence> EVIDENCE = List.of(
            evidence(
                    "colosseum-archaeological-park",
                    "Colosseum, Roman Forum and Palatine Hill",
                    OfficialBookingPolicy.TIMED_RESERVATION_REQUIRED,
                    "The Colosseum requires entry at a reserved time. The Roman Forum and Palatine Hill use the same combined ticket.",
                    details(
                            "Ancient Rome's largest amphitheatre. The standard official visit is combined with the Roman Forum and Palatine Hill.",
                            "Official standard combined ticket",
                            List.of(
                                    "Timed entry to the Colosseum",
                                    "Entry to the Roman Forum",
                                    "Entry to Palatine Hill"),
                            "Recommended starting point",
                            "Covers the three main sites in one official combined ticket."),
                    openingDays(
                            "Open every day except 1 January and 25 December.",
                            Set.of(),
                            SundayRule.SAME_AS_OTHER_WEEKS,
                            Set.of(NEW_YEAR, CHRISTMAS),
                            Set.of(),
                            "https://colosseo.it/en/opening-times-and-tickets/",
                            LocalDate.of(2026, 12, 22)),
                    "https://colosseo.it/en/opening-times-and-tickets/",
                    "https://ticketing.colosseo.it/en",
                    LocalDate.of(2026, 12, 22)),
            evidence(
                    "borghese-gallery",
                    "Borghese Gallery",
                    OfficialBookingPolicy.TIMED_RESERVATION_REQUIRED,
                    "Every visitor needs a ticket for a chosen date and time slot, and a visit lasts up to two hours.",
                    details(
                            "An art museum in Villa Borghese with visits organised in reserved two-hour slots.",
                            "Official timed museum ticket",
                            List.of("Reserved entry to the Borghese Gallery", "A two-hour visit slot"),
                            "Official timed ticket",
                            "The official visit requires a reservation for a fixed two-hour slot."),
                    openingDays(
                            "Open Tuesday to Sunday. Closed on Mondays, 1 January and 25 December.",
                            Set.of(DayOfWeek.MONDAY),
                            SundayRule.SAME_AS_OTHER_WEEKS,
                            Set.of(NEW_YEAR, CHRISTMAS),
                            Set.of(),
                            "https://galleriaborghese.cultura.gov.it/en/visita/",
                            LocalDate.of(2026, 11, 24)),
                    "https://galleriaborghese.cultura.gov.it/en/visita/",
                    "https://portale.museiitaliani.it/b2c/buyTicketless/b3c4c0c6-a7b3-4e0b-a10a-113f5be44d51",
                    LocalDate.of(2026, 11, 24)),
            evidence(
                    "domus-aurea",
                    "Domus Aurea",
                    OfficialBookingPolicy.TIMED_RESERVATION_REQUIRED,
                    "The official operator schedules visits in fixed time slots, on Fridays, Saturdays and Sundays only.",
                    details(
                            "Nero's archaeological palace complex, visited through limited scheduled admission slots.",
                            "Official scheduled admission",
                            List.of("Entry to the Domus Aurea", "A reserved admission slot"),
                            "Official scheduled visit",
                            "Limited official slots make this the clearest place to start."),
                    openingDays(
                            "Open on Fridays, Saturdays and Sundays only. Closed on the first Sunday of each month, 1 January and 25 December.",
                            Set.of(DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY, DayOfWeek.THURSDAY),
                            SundayRule.CLOSED_ON_FIRST_SUNDAY,
                            Set.of(NEW_YEAR, CHRISTMAS),
                            Set.of(),
                            "https://colosseo.it/en/opening-times-and-tickets/",
                            LocalDate.of(2026, 12, 22)),
                    "https://colosseo.it/en/opening-times-and-tickets/",
                    "https://ticketing.colosseo.it/en",
                    LocalDate.of(2026, 12, 22)),
            evidence(
                    "capitoline-museums",
                    "Capitoline Museums",
                    OfficialBookingPolicy.ADVANCE_BOOKING_RECOMMENDED,
                    "Individual visitors can buy a same-day ticket, while the official site recommends advance online purchase.",
                    details(
                            "Rome's civic museum collection on Capitoline Hill.",
                            "Official museum admission",
                            List.of("Entry to the Capitoline Museums"),
                            "Official standard ticket",
                            "The official route supports both same-day and advance purchase."),
                    openingDays(
                            "Open every day except 1 May and 25 December.",
                            Set.of(),
                            SundayRule.SAME_AS_OTHER_WEEKS,
                            Set.of(MonthDay.of(5, 1), CHRISTMAS),
                            Set.of(),
                            "https://www.museicapitolini.org/en/informazioni_pratiche/orari_e_indirizzi",
                            CHECKED_LIVE),
                    "https://www.museicapitolini.org/en/biglietti-e-prenotazioni/tickets-and-videoguides",
                    "https://museiincomuneroma.vivaticket.it/",
                    CHECKED_LIVE),
            evidence(
                    "st-peters-basilica",
                    "St. Peter's Basilica",
                    OfficialBookingPolicy.FREE_GENERAL_ENTRY,
                    "Ordinary entry is free. The optional paid reservation guarantees a time and includes a digital audio guide.",
                    details(
                            "The principal basilica of Vatican City. Ordinary entry is free.",
                            "Free general entry",
                            List.of("Ordinary entry to St. Peter's Basilica"),
                            "Free general entry",
                            "A paid timed reservation is optional and includes a digital audio guide."),
                    openingDays(
                            "The basilica publishes daily opening hours and no weekly closing day. Papal events can limit access.",
                            Set.of(),
                            SundayRule.SAME_AS_OTHER_WEEKS,
                            Set.of(),
                            Set.of(),
                            "https://www.basilicasanpietro.va/en/opening-hours",
                            CHECKED_LIVE),
                    "https://www.basilicasanpietro.va/en/faq/is-it-possible-to-book-entrance-to-st-peter-s-basilica",
                    "https://booking.basilicasanpietro.va/en/",
                    CHECKED_LIVE),
            evidence(
                    "baths-of-caracalla",
                    "Baths of Caracalla",
                    OfficialBookingPolicy.NO_ADVANCE_RESERVATION_REQUIRED,
                    "The official site sells tickets at the entrance as well as online, and does not say that an ordinary visit must be reserved.",
                    details(
                            "A large Roman imperial bath complex open as an archaeological site.",
                            "Official standard admission",
                            List.of("Entry to the Baths of Caracalla"),
                            "Official standard ticket",
                            "The official source does not say that an ordinary visit must be reserved."),
                    openingDays(
                            "Open Tuesday to Sunday. Closed on Mondays and 25 December.",
                            Set.of(DayOfWeek.MONDAY),
                            SundayRule.SAME_AS_OTHER_WEEKS,
                            Set.of(CHRISTMAS),
                            Set.of(),
                            "https://soprintendenzaspecialeroma.it/luoghi/terme-di-caracalla/",
                            CHECKED_LIVE),
                    "https://soprintendenzaspecialeroma.it/luoghi/terme-di-caracalla/",
                    "https://www.museiitaliani.it/musei/c763f66b-8295-4800-a92d-b96a26659396",
                    CHECKED_LIVE),
            evidence(
                    "trevi-fountain",
                    "Trevi Fountain",
                    OfficialBookingPolicy.OPTIONAL_PAID_AREA,
                    "The fountain can be seen from outside for free. Entering the inner area requires a ticket for visitors who do not live in Rome.",
                    details(
                            "Rome's monumental Baroque fountain. The outside viewing area remains free.",
                            "Optional inner-area ticket",
                            List.of("Entry to the enclosed inner area"),
                            "Optional paid area",
                            "The normal outside view is free; only the enclosed area needs a ticket."),
                    openingDays(
                            "The outside view is always open. The paid inner area is open every day, with changes on some Mondays.",
                            Set.of(),
                            SundayRule.SAME_AS_OTHER_WEEKS,
                            Set.of(),
                            Set.of(),
                            "https://fontanaditrevi.roma.it/",
                            CHECKED_LIVE),
                    "https://fontanaditrevi.roma.it/",
                    "https://fontanaditrevi.vivaticket.it/",
                    CHECKED_LIVE),
            evidence(
                    "vatican-museums-sistine-chapel",
                    "Vatican Museums and Sistine Chapel",
                    OfficialBookingPolicy.TICKET_REQUIRED_TIMING_UNKNOWN,
                    "The official ticket covers the museums and Sistine Chapel, and an official online booking route is available.",
                    details(
                            "The Vatican art collections, with the Sistine Chapel included in the museum visit.",
                            "Official Vatican Museums ticket",
                            List.of("Entry to the Vatican Museums", "Entry to the Sistine Chapel"),
                            "Official combined visit",
                            "The official ticket covers both the museums and the Sistine Chapel."),
                    VATICAN_OPENING_DAYS,
                    "https://www.museivaticani.va/content/museivaticani/en/organizza-visita/tariffe-e-biglietti.html",
                    "https://tickets.museivaticani.va/home",
                    CHECKED_LIVE),
            evidence(
                    "pantheon",
                    "Pantheon",
                    OfficialBookingPolicy.TICKET_REQUIRED_TIMING_UNKNOWN,
                    "A ticket is for a chosen time slot. Tickets go on sale in the middle of the previous month, and skip-the-line entry does not exist.",
                    details(
                            "A preserved ancient Roman monument, now visited as a ticketed cultural site.",
                            "Official Pantheon ticket",
                            List.of("Entry to the Pantheon"),
                            "Official standard ticket",
                            "Use the official route because the operator states that skip-the-line entry does not exist."),
                    openingDays(
                            "Open every day except 1 January and 25 December. Religious services can limit visits.",
                            Set.of(),
                            SundayRule.SAME_AS_OTHER_WEEKS,
                            Set.of(NEW_YEAR, CHRISTMAS),
                            Set.of(),
                            "https://direzionemuseiroma.cultura.gov.it/en/pantheon/",
                            LocalDate.of(2026, 10, 29)),
                    "https://direzionemuseiroma.cultura.gov.it/en/pantheon/",
                    "https://portale.museiitaliani.it/b2c/buyTicketless/33f77159-0acd-40c4-8524-701f33aae108",
                    LocalDate.of(2026, 10, 29)),
            evidence(
                    "castel-sant-angelo",
                    "Castel Sant'Angelo",
                    OfficialBookingPolicy.ADVANCE_BOOKING_RECOMMENDED,
                    "The official operator recommends booking a ticket for any day, especially at weekends and on public holidays. Tickets are issued in the visitor's name.",
                    details(
                            "A historic fortress and national museum beside the River Tiber.",
                            "Official museum admission",
                            List.of("Entry to Castel Sant'Angelo"),
                            "Official standard ticket",
                            "Use the named official ticket and bring matching identification."),
                    openingDays(
                            "Open Tuesday to Sunday. Closed on Mondays, 1 January and 25 December, apart from special openings.",
                            Set.of(DayOfWeek.MONDAY),
                            SundayRule.SAME_AS_OTHER_WEEKS,
                            Set.of(NEW_YEAR, CHRISTMAS),
                            Set.of(),
                            "https://direzionemuseiroma.cultura.gov.it/museo-nazionale-di-castel-santangelo/",
                            LocalDate.of(2026, 12, 18)),
                    "https://direzionemuseiroma.cultura.gov.it/museo-nazionale-di-castel-santangelo/",
                    "https://www.museiitaliani.it/musei/8a0b28e3-bbd8-4b9f-9914-d1a994c93746",
                    LocalDate.of(2026, 12, 18)));

    public List<OfficialBookingEvidence> findAll() {
        return EVIDENCE;
    }

    private static OfficialBookingEvidence evidence(
            String attractionId,
            String attractionName,
            OfficialBookingPolicy policy,
            String factualBasis,
            OfficialAttractionDetails details,
            OfficialOpeningDays openingDays,
            String sourceUrl,
            String bookingUrl,
            LocalDate checkedOn) {
        return new OfficialBookingEvidence(
                attractionId,
                attractionName,
                policy,
                factualBasis,
                details,
                openingDays,
                URI.create(sourceUrl),
                URI.create(bookingUrl),
                checkedOn);
    }

    private static OfficialOpeningDays openingDays(
            String summary,
            Set<DayOfWeek> closedWeekdays,
            SundayRule sundayRule,
            Set<MonthDay> closedEveryYear,
            Set<LocalDate> closedDates,
            String sourceUrl,
            LocalDate checkedOn) {
        return new OfficialOpeningDays(
                summary,
                closedWeekdays,
                sundayRule,
                closedEveryYear,
                closedDates,
                URI.create(sourceUrl),
                checkedOn);
    }

    private static OfficialAttractionDetails details(
            String overview,
            String ticketName,
            List<String> includedItems,
            String recommendationLabel,
            String recommendationReason) {
        return new OfficialAttractionDetails(
                overview,
                ticketName,
                includedItems,
                recommendationLabel,
                recommendationReason);
    }
}
