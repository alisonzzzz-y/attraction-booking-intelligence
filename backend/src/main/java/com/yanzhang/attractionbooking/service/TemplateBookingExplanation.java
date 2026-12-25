package com.yanzhang.attractionbooking.service;

import com.yanzhang.attractionbooking.aiexplanation.BookingExplanationFact;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class TemplateBookingExplanation {

    /** The facts arrive in the same order as the results page. */
    public String summary(BookingExplanationFacts facts) {
        List<String> planned = names(facts, false);
        List<String> walkIn = names(facts, true);
        List<String> sentences = new ArrayList<>();
        if (!planned.isEmpty()) {
            sentences.add("Start with " + planned.getFirst() + ", which has the earliest booking target.");
            if (planned.size() > 1) {
                sentences.add("Then book " + String.join(", followed by ", planned.subList(1, Math.min(planned.size(), 3))) + ".");
            }
        }
        if (!walkIn.isEmpty()) {
            sentences.add("Leave " + joined(walkIn)
                    + " until last, because an ordinary visit does not need advance booking.");
        }
        return String.join(" ", sentences);
    }

    private static List<String> names(BookingExplanationFacts facts, boolean canWait) {
        return facts.facts().stream()
                .filter(fact -> "CAN_WAIT".equals(fact.priority()) == canWait)
                .map(BookingExplanationFact::attractionName)
                .toList();
    }

    private static String joined(List<String> names) {
        return names.size() == 1
                ? names.getFirst()
                : String.join(", ", names.subList(0, names.size() - 1)) + " and " + names.getLast();
    }
}
