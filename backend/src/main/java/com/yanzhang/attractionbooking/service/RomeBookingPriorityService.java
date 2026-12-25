package com.yanzhang.attractionbooking.service;

import com.yanzhang.attractionbooking.bookingpriority.BookingPlanningTargets;
import com.yanzhang.attractionbooking.bookingpriority.BookingPriorityAssessment;
import com.yanzhang.attractionbooking.bookingpriority.RomeBookingPriorityQuery;
import com.yanzhang.attractionbooking.repository.RomeOfficialBookingEvidenceRepository;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class RomeBookingPriorityService implements RomeBookingPriorityQuery {

    private static final long MAXIMUM_STAY_DAYS = 31;

    private final RomeOfficialBookingEvidenceRepository repository;
    private final BookingPriorityCalculator calculator;

    public RomeBookingPriorityService(
            RomeOfficialBookingEvidenceRepository repository,
            BookingPriorityCalculator calculator) {
        this.repository = repository;
        this.calculator = calculator;
    }

    @Override
    public List<BookingPriorityAssessment> assess(LocalDate stayStartDate, LocalDate stayEndDate) {
        validate(stayStartDate, stayEndDate);
        return repository.findAll().stream()
                .map(calculator::assess)
                .sorted(BookingPlanningTargets.BOOKING_ORDER)
                .toList();
    }

    private static void validate(LocalDate stayStartDate, LocalDate stayEndDate) {
        if (stayStartDate == null || stayEndDate == null) {
            throw new IllegalArgumentException("Both stay dates are required");
        }
        long inclusiveStayDays = ChronoUnit.DAYS.between(stayStartDate, stayEndDate) + 1;
        if (inclusiveStayDays <= 0) {
            throw new IllegalArgumentException("Stay end date must not be before start date");
        }
        if (inclusiveStayDays > MAXIMUM_STAY_DAYS) {
            throw new IllegalArgumentException("Rome MVP stays cannot exceed 31 days");
        }
    }
}
