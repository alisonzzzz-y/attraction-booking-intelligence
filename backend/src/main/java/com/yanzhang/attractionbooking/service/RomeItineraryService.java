package com.yanzhang.attractionbooking.service;

import com.yanzhang.attractionbooking.aiexplanation.internal.AiExplanationClientException;
import com.yanzhang.attractionbooking.aiexplanation.internal.AiUsageBudget;
import com.yanzhang.attractionbooking.aiexplanation.internal.ItineraryModelClient;
import com.yanzhang.attractionbooking.aiexplanation.internal.ItineraryModelClient.AttractionFacts;
import com.yanzhang.attractionbooking.aiexplanation.internal.ItineraryModelClient.ItineraryFacts;
import com.yanzhang.attractionbooking.aiexplanation.internal.ItineraryModelClient.Proposal;
import com.yanzhang.attractionbooking.bookingpriority.BookingPriorityAssessment;
import com.yanzhang.attractionbooking.bookingpriority.RomeBookingPriorityQuery;
import com.yanzhang.attractionbooking.itinerary.ItineraryDay;
import com.yanzhang.attractionbooking.itinerary.ItineraryDraft;
import com.yanzhang.attractionbooking.itinerary.ItineraryDraft.ChatStatus;
import com.yanzhang.attractionbooking.itinerary.ItineraryDraft.Source;
import com.yanzhang.attractionbooking.itinerary.ItineraryDraft.UnsupportedRequest;
import com.yanzhang.attractionbooking.itinerary.ItineraryRequest;
import com.yanzhang.attractionbooking.itinerary.RomeArea;
import com.yanzhang.attractionbooking.itinerary.RomeItineraryRules;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

/**
 * Drafts a day plan. The rules always work without a model. A model proposal is shown only after it
 * passes the same rules, and nothing is saved here.
 */
@Service
public class RomeItineraryService {

    private static final Logger LOGGER = LoggerFactory.getLogger(RomeItineraryService.class);

    /** Shared by all visitors, so the limit needs no visitor tracking. */
    static final int MAXIMUM_CHATS_PER_HOUR = 30;

    private final RomeBookingPriorityQuery bookingPriorityQuery;
    private final Optional<ItineraryModelClient> modelClient;
    private final AiUsageBudget budget;
    private final Clock clock;
    private final Deque<Instant> recentChats = new ArrayDeque<>();

    @Autowired
    public RomeItineraryService(
            RomeBookingPriorityQuery bookingPriorityQuery,
            Optional<ItineraryModelClient> modelClient,
            AiUsageBudget budget) {
        this(bookingPriorityQuery, modelClient, budget, Clock.systemUTC());
    }

    public RomeItineraryService(
            RomeBookingPriorityQuery bookingPriorityQuery,
            Optional<ItineraryModelClient> modelClient,
            AiUsageBudget budget,
            Clock clock) {
        this.bookingPriorityQuery = bookingPriorityQuery;
        this.modelClient = modelClient;
        this.budget = budget;
        this.clock = clock;
    }

    public ItineraryDraft draft(ItineraryRequest request) {
        List<BookingPriorityAssessment> catalogue =
                bookingPriorityQuery.assess(request.stayStartDate(), request.stayEndDate());
        RomeItineraryRules rules = new RomeItineraryRules(
                catalogue, request.stayStartDate(), request.stayEndDate(), request.stopsPerDay());
        List<String> candidates = rules.candidates(request.selectedAttractionIds());

        if (!request.messages().isEmpty()) {
            Optional<ItineraryDraft> answered = chat(request, catalogue, rules, candidates);
            if (answered.isPresent()) {
                return answered.get();
            }
        }
        List<ItineraryDay> days = rules.draft(candidates);
        return new ItineraryDraft(
                Source.RULES,
                request.messages().isEmpty() ? ChatStatus.NOT_REQUESTED : ChatStatus.UNAVAILABLE,
                chatAvailable(),
                UnsupportedRequest.NONE,
                days,
                rules.leftOut(candidates, days, Source.RULES));
    }

    private Optional<ItineraryDraft> chat(
            ItineraryRequest request,
            List<BookingPriorityAssessment> catalogue,
            RomeItineraryRules rules,
            List<String> candidates) {
        if (!chatAvailable() || !allowedByHourlyLimit()) {
            return Optional.empty();
        }
        Proposal proposal;
        try {
            proposal = modelClient.orElseThrow().propose(facts(request, catalogue, rules), request.messages());
        } catch (AiExplanationClientException exception) {
            LOGGER.warn("The planning model gave no usable answer: {}", exception.getMessage());
            return Optional.empty();
        }
        Optional<List<ItineraryDay>> checked = rules.checked(proposal.days());
        if (checked.isEmpty()) {
            LOGGER.warn("A model day plan was rejected by the itinerary rules");
        }
        return checked.map(days -> new ItineraryDraft(
                Source.MODEL,
                ChatStatus.ANSWERED,
                true,
                proposal.unsupportedRequest(),
                days,
                rules.leftOut(candidates, days, Source.MODEL)));
    }

    private boolean chatAvailable() {
        return modelClient.isPresent() && budget.isConfigured();
    }

    private synchronized boolean allowedByHourlyLimit() {
        Instant now = clock.instant();
        Instant oneHourAgo = now.minus(Duration.ofHours(1));
        while (!recentChats.isEmpty() && !recentChats.peekFirst().isAfter(oneHourAgo)) {
            recentChats.removeFirst();
        }
        if (recentChats.size() >= MAXIMUM_CHATS_PER_HOUR) {
            return false;
        }
        recentChats.addLast(now);
        return true;
    }

    private static ItineraryFacts facts(
            ItineraryRequest request, List<BookingPriorityAssessment> catalogue, RomeItineraryRules rules) {
        return new ItineraryFacts(
                request.stayStartDate().datesUntil(request.stayEndDate().plusDays(1)).toList(),
                request.stopsPerDay(),
                catalogue.stream()
                        .map(assessment -> new AttractionFacts(
                                assessment.attractionId(),
                                assessment.attractionName(),
                                RomeArea.of(assessment.attractionId()).label(),
                                assessment.officialEvidence().details().overview(),
                                rules.openDates(assessment.attractionId())))
                        .toList(),
                // Unknown IDs and invalid plans from the browser never reach the model.
                request.selectedAttractionIds().isEmpty() ? List.of() : rules.candidates(request.selectedAttractionIds()),
                rules.checked(request.currentDays()).orElse(List.of()));
    }
}
