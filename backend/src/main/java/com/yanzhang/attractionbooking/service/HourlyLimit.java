package com.yanzhang.attractionbooking.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;

/** Counts uses over a sliding hour. Shared by all visitors, so it needs no visitor tracking. */
final class HourlyLimit {

    private final int maximum;
    private final Clock clock;
    private final Deque<Instant> recentUses = new ArrayDeque<>();

    HourlyLimit(int maximum, Clock clock) {
        this.maximum = maximum;
        this.clock = clock;
    }

    synchronized boolean tryUse() {
        Instant now = clock.instant();
        Instant oneHourAgo = now.minus(Duration.ofHours(1));
        while (!recentUses.isEmpty() && !recentUses.peekFirst().isAfter(oneHourAgo)) {
            recentUses.removeFirst();
        }
        if (recentUses.size() >= maximum) {
            return false;
        }
        recentUses.addLast(now);
        return true;
    }
}
