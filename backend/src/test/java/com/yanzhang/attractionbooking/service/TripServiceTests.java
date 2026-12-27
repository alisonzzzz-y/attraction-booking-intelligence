package com.yanzhang.attractionbooking.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.yanzhang.attractionbooking.entity.TripDateMode;
import com.yanzhang.attractionbooking.entity.TripEntity;
import com.yanzhang.attractionbooking.repository.RomeOfficialBookingEvidenceRepository;
import com.yanzhang.attractionbooking.repository.TripRepository;
import com.yanzhang.attractionbooking.service.TripService.SaveTripCommand;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class TripServiceTests {

    private static final Instant START = Instant.parse("2026-12-27T10:00:00Z");

    private final TripRepository trips = mock(TripRepository.class);
    private final Clock clock = mock(Clock.class);
    private TripService service;

    @BeforeEach
    void setUp() {
        when(clock.instant()).thenReturn(START);
        when(clock.getZone()).thenReturn(ZoneOffset.UTC);
        when(trips.save(any(TripEntity.class))).thenAnswer(call -> call.getArgument(0));
        service = new TripService(trips, new RomeOfficialBookingEvidenceRepository(), clock);
    }

    @Test
    void savesAttractionsFromTheCatalogue() {
        assertThat(service.create(tripWith("pantheon", "domus-aurea")).attractionIds())
                .containsExactly("pantheon", "domus-aurea");
    }

    @Test
    void rejectsAnAttractionOutsideTheCatalogue() {
        assertThatThrownBy(() -> service.create(tripWith("pantheon", "eiffel-tower")))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Rome catalogue");
        verify(trips, never()).save(any());
    }

    @Test
    void limitsNewTripsPerHourButStillAllowsChanges() {
        for (int saved = 0; saved < TripService.MAXIMUM_NEW_TRIPS_PER_HOUR; saved++) {
            service.create(tripWith("pantheon"));
        }

        assertThatThrownBy(() -> service.create(tripWith("pantheon")))
                .isInstanceOfSatisfying(ResponseStatusException.class, exception ->
                        assertThat(exception.getStatusCode()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS));

        when(trips.findById("saved")).thenReturn(Optional.of(new TripEntity("saved", START)));
        assertThat(service.replace("saved", tripWith("trevi-fountain")).attractionIds())
                .containsExactly("trevi-fountain");

        when(clock.instant()).thenReturn(START.plus(Duration.ofHours(1)));
        assertThat(service.create(tripWith("pantheon")).attractionIds()).containsExactly("pantheon");
    }

    @Test
    void anInvalidTripDoesNotUseUpTheHourlyLimit() {
        for (int attempt = 0; attempt < TripService.MAXIMUM_NEW_TRIPS_PER_HOUR; attempt++) {
            assertThatThrownBy(() -> service.create(tripWith("eiffel-tower")))
                    .isInstanceOf(IllegalArgumentException.class);
        }

        assertThat(service.create(tripWith("pantheon")).attractionIds()).containsExactly("pantheon");
    }

    private static SaveTripCommand tripWith(String... attractionIds) {
        return new SaveTripCommand(
                "Rome",
                LocalDate.of(2027, 6, 20),
                LocalDate.of(2027, 6, 25),
                TripDateMode.EXACT,
                null,
                null,
                null,
                List.of(attractionIds));
    }
}
