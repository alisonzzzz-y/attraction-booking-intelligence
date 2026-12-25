package com.yanzhang.attractionbooking.aiexplanation.internal;

/** The monthly token limit shared by every model feature. */
public interface AiUsageBudget {

    /** Sets aside the most a request could use. Returns false when the month has no room left. */
    boolean reserve(long tokens);

    /** Replaces a reservation with the number of tokens the provider reported. */
    void settle(long reservedTokens, long usedTokens);
}
