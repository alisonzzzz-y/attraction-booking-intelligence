package com.yanzhang.attractionbooking.controller;

import com.yanzhang.attractionbooking.itinerary.ItineraryDay;
import com.yanzhang.attractionbooking.itinerary.ItineraryDraft;
import com.yanzhang.attractionbooking.itinerary.ItineraryRequest;
import com.yanzhang.attractionbooking.itinerary.RomeArea;
import com.yanzhang.attractionbooking.service.RomeItineraryService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/rome/itinerary-drafts")
public class RomeItineraryController {

    private final RomeItineraryService service;

    public RomeItineraryController(RomeItineraryService service) {
        this.service = service;
    }

    /** POST because the messages must not appear in a URL or an access log. Nothing is stored. */
    @PostMapping
    DraftResponse draft(@Valid @RequestBody DraftRequest request) {
        return DraftResponse.from(service.draft(request.toRequest()));
    }

    record DraftRequest(
            @NotNull LocalDate stayStartDate,
            @NotNull LocalDate stayEndDate,
            @NotNull @Min(1) @Max(ItineraryRequest.MAXIMUM_STOPS_PER_DAY) Integer stopsPerDay,
            @NotNull @Size(max = 50) List<@NotBlank @Size(max = 120) String> selectedAttractionIds,
            @NotNull @Size(max = 6) List<@NotBlank @Size(max = 300) String> messages,
            @NotNull @Size(max = 31) List<@Valid @NotNull DayInput> currentDays) {

        ItineraryRequest toRequest() {
            return new ItineraryRequest(
                    stayStartDate,
                    stayEndDate,
                    stopsPerDay,
                    selectedAttractionIds,
                    messages,
                    currentDays.stream()
                            .map(day -> new ItineraryDay(day.date(), day.attractionIds()))
                            .toList());
        }
    }

    record DayInput(
            @NotNull LocalDate date,
            @NotNull @Size(max = ItineraryRequest.MAXIMUM_STOPS_PER_DAY)
                    List<@NotBlank @Size(max = 120) String> attractionIds) {}

    record DraftResponse(
            String source,
            String chatStatus,
            boolean chatAvailable,
            String unsupportedRequest,
            List<DayView> days,
            List<LeftOutView> leftOut) {

        static DraftResponse from(ItineraryDraft draft) {
            return new DraftResponse(
                    draft.source().name(),
                    draft.chatStatus().name(),
                    draft.chatAvailable(),
                    draft.unsupportedRequest().name(),
                    draft.days().stream().map(DayView::from).toList(),
                    draft.leftOut().stream()
                            .map(item -> new LeftOutView(item.attractionId(), item.reason().name()))
                            .toList());
        }
    }

    record DayView(LocalDate date, List<StopView> stops) {

        static DayView from(ItineraryDay day) {
            return new DayView(
                    day.date(),
                    day.attractionIds().stream()
                            .map(id -> new StopView(id, RomeArea.of(id).label()))
                            .toList());
        }
    }

    record StopView(String attractionId, String area) {}

    record LeftOutView(String attractionId, String reason) {}
}
